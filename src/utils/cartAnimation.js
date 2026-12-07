const CART_TARGET_SELECTOR = '[data-floating-cart-target]';
const CART_IMAGE_SELECTOR = 'img, video, [role="img"]';
const FLIGHT_DURATION = 1500;

function findSource(trigger) {
  const scope = trigger?.closest?.('[data-cart-fly-card], [role="dialog"]') || document;
  const imageFrame = scope.querySelector?.('[data-cart-fly-image]');
  const activeFrame = imageFrame?.querySelector('[data-cart-fly-active]') || imageFrame;
  const candidates = activeFrame ? [...activeFrame.querySelectorAll(CART_IMAGE_SELECTOR)] : [];
  const visibleMedia = candidates.find(node => {
    const rect = node.getBoundingClientRect();
    const style = window.getComputedStyle(node);
    return rect.width > 2 && rect.height > 2 && style.display !== 'none' &&
      style.visibility !== 'hidden' && Number(style.opacity) > 0.2;
  });
  return visibleMedia || candidates[0] || activeFrame ||
    document.querySelector('[data-cart-fly-image]')?.querySelector(CART_IMAGE_SELECTOR) ||
    document.querySelector('[data-cart-fly-image]');
}

function makeFlyer(source) {
  const tag = source.tagName?.toLowerCase();
  let flyer;

  if (tag === 'img') {
    flyer = document.createElement('img');
    flyer.src = source.currentSrc || source.src;
    flyer.alt = '';
    flyer.style.objectFit = 'cover';
  } else if (tag === 'video') {
    flyer = document.createElement('img');
    flyer.src = source.poster || '';
    flyer.alt = '';
    flyer.style.objectFit = 'cover';
  } else {
    flyer = document.createElement('div');
    const computed = window.getComputedStyle(source);
    flyer.style.backgroundImage = computed.backgroundImage;
    flyer.style.backgroundSize = computed.backgroundSize;
    flyer.style.backgroundPosition = computed.backgroundPosition;
    flyer.style.backgroundRepeat = computed.backgroundRepeat;
    flyer.style.backgroundColor = computed.backgroundColor;
  }

  flyer.setAttribute('aria-hidden', 'true');
  Object.assign(flyer.style, {
    position: 'fixed',
    zIndex: '9999',
    pointerEvents: 'none',
    left: '0',
    top: '0',
    width: '1px',
    height: '1px',
    margin: '0',
    padding: '0',
    border: '1px solid rgba(255,255,255,.82)',
    borderRadius: '10px',
    overflow: 'hidden',
    objectFit: 'cover',
    boxShadow: '0 18px 42px rgba(20,10,10,.32)',
    transformOrigin: 'center center',
    willChange: 'transform, opacity, filter',
  });
  return flyer;
}

function bounceCart(target) {
  if (typeof target.animate === 'function') {
    target.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.14)' },
        { transform: 'scale(.97)' },
        { transform: 'scale(1)' },
      ],
      { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' }
    );
    return;
  }
  target.classList.remove('cart-target-bounce');
  void target.offsetWidth;
  target.classList.add('cart-target-bounce');
  window.setTimeout(() => target.classList.remove('cart-target-bounce'), 500);
}

/**
 * Flies the selected product photo into the floating cart.
 * The cart is updated only when the 1.5 second flight reaches its destination.
 */
export function flyProductToCart(trigger, onArrive) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    onArrive?.();
    return;
  }

  const target = document.querySelector(CART_TARGET_SELECTOR);
  const source = findSource(trigger);
  if (!target || !source) {
    onArrive?.();
    return;
  }

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (from.width < 2 || from.height < 2 || to.width < 2 || to.height < 2) {
    onArrive?.();
    return;
  }

  const aspect = from.width / from.height || 0.75;
  const width = Math.min(116, Math.max(68, from.width * 0.4));
  const height = Math.min(142, Math.max(84, width / aspect));
  const startX = from.left + from.width / 2;
  const startY = from.top + from.height / 2;
  const endX = to.left + to.width / 2;
  const endY = to.top + to.height / 2;
  const deltaX = endX - startX;
  const deltaY = endY - startY;

  const flyer = makeFlyer(source);
  Object.assign(flyer.style, {
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${width}px`,
    height: `${height}px`,
    transform: 'translate(-50%, -50%) scale(.76)',
  });
  document.body.appendChild(flyer);

  const isButton = trigger?.tagName?.toLowerCase() === 'button';
  if (isButton) {
    trigger.disabled = true;
    trigger.setAttribute('aria-busy', 'true');
  }

  let completed = false;
  const finish = () => {
    if (completed) return;
    completed = true;
    flyer.remove();
    if (isButton && trigger.isConnected) {
      trigger.disabled = false;
      trigger.removeAttribute('aria-busy');
    }
    onArrive?.();
    bounceCart(target);
  };

  if (typeof flyer.animate !== 'function') {
    // Older browsers still add the item after the same visual timing.
    flyer.remove();
    window.setTimeout(finish, FLIGHT_DURATION);
    return;
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const keyframes = reducedMotion
    ? [
        { transform: 'translate(-50%, -50%) scale(.9)', opacity: 1, offset: 0 },
        { transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(.18)`, opacity: 0.12, offset: 1 },
      ]
    : [
        // Lift the product image out of its card.
        {
          transform: 'translate(-50%, -50%) scale(.78) rotate(0deg)',
          opacity: 1,
          filter: 'brightness(1)',
          offset: 0,
          easing: 'cubic-bezier(.2,.75,.25,1)',
        },
        // Make it visibly rise and grow before it starts moving across the page.
        {
          transform: 'translate(-50%, calc(-50% - 42px)) scale(1.1) rotate(-2deg)',
          opacity: 1,
          filter: 'brightness(1.06)',
          offset: 0.18,
          easing: 'cubic-bezier(.2,.8,.25,1)',
        },
        // Brief floating pause so the selected photo is clearly visible.
        {
          transform: 'translate(-50%, calc(-50% - 46px)) scale(1.08) rotate(0deg)',
          opacity: 1,
          filter: 'brightness(1.04)',
          offset: 0.29,
          easing: 'cubic-bezier(.35,0,.2,1)',
        },
        // Slow, arcing flight toward the cart.
        {
          transform: `translate(calc(-50% + ${deltaX * 0.46}px), calc(-50% + ${deltaY * 0.46 - 112}px)) scale(.82) rotate(7deg)`,
          opacity: 1,
          filter: 'brightness(1.02)',
          offset: 0.67,
          easing: 'cubic-bezier(.35,.05,.35,1)',
        },
        {
          transform: `translate(calc(-50% + ${deltaX * 0.82}px), calc(-50% + ${deltaY * 0.82 - 34}px)) scale(.48) rotate(-5deg)`,
          opacity: 0.92,
          filter: 'brightness(1)',
          offset: 0.88,
          easing: 'cubic-bezier(.22,1,.36,1)',
        },
        // Shrink neatly into the cart.
        {
          transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(.12) rotate(10deg)`,
          opacity: 0.08,
          filter: 'brightness(1)',
          offset: 1,
        },
      ];

  const animation = flyer.animate(keyframes, {
    duration: FLIGHT_DURATION,
    easing: 'linear',
    fill: 'forwards',
  });
  animation.onfinish = finish;
  animation.oncancel = finish;
}
