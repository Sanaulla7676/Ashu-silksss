const CART_TARGET_SELECTOR = '[data-floating-cart-target]';
const CART_IMAGE_SELECTOR = 'img, video, [role="img"]';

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
    border: '1px solid rgba(255,255,255,.72)',
    borderRadius: '9px',
    overflow: 'hidden',
    objectFit: 'cover',
    boxShadow: '0 14px 34px rgba(20,10,10,.28)',
    transformOrigin: 'center center',
    willChange: 'transform, opacity',
  });
  return flyer;
}

export function flyProductToCart(trigger) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const target = document.querySelector(CART_TARGET_SELECTOR);
  const source = findSource(trigger);
  if (!target || !source) return;

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (from.width < 2 || from.height < 2 || to.width < 2 || to.height < 2) return;

  const aspect = from.width / from.height || 0.75;
  const width = Math.min(108, Math.max(64, from.width * 0.38));
  const height = Math.min(132, Math.max(78, width / aspect));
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
    transform: 'translate(-50%, -50%)',
  });
  document.body.appendChild(flyer);

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const bounceCart = () => {
    if (typeof target.animate === 'function') {
      target.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.16)' },
          { transform: 'scale(.96)' },
          { transform: 'scale(1)' },
        ],
        { duration: 420, easing: 'ease-out' }
      );
      return;
    }
    target.classList.remove('cart-target-bounce');
    void target.offsetWidth;
    target.classList.add('cart-target-bounce');
    window.setTimeout(() => target.classList.remove('cart-target-bounce'), 500);
  };

  if (typeof flyer.animate !== 'function') {
    flyer.remove();
    bounceCart();
    return;
  }

  const keyframes = reducedMotion
    ? [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(.18)`, opacity: 0.1 },
      ]
    : [
        { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
        { transform: `translate(calc(-50% + ${deltaX * 0.52}px), calc(-50% + ${deltaY * 0.52 - 82}px)) scale(.78) rotate(-8deg)`, opacity: 1, offset: 0.58 },
        { transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(.16) rotate(12deg)`, opacity: 0.12, offset: 1 },
      ];

  const animation = flyer.animate(keyframes, {
    duration: reducedMotion ? 180 : 720,
    easing: 'cubic-bezier(.22, 1, .36, 1)',
    fill: 'forwards',
  });
  animation.onfinish = () => {
    flyer.remove();
    bounceCart();
  };
  animation.oncancel = () => flyer.remove();
}
