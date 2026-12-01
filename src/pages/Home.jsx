import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, ChevronDown } from 'lucide-react';
import { animate, motion, useInView, useScroll, useSpring, useTransform } from 'framer-motion';
import toast from 'react-hot-toast';
import ProductMedia from '../components/ProductMedia';
import LuxuryProductCard, { ProductCardSkeleton } from '../components/LuxuryProductCard';
import QuickViewModal from '../components/QuickViewModal';
import { useProducts } from '../hooks/useProducts';
import { useHero } from '../context/HeroContext';
import { useCategories as useCategorySettings } from '../context/CategoryContext';
import { createEnquiry } from '../services/firestore';
import { mediaUrl, discountPercent } from '../utils';
import { storeInfo } from '../data';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const staggerFast = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };

// Content rises and un-blurs as it enters view.
const reveal = {
  hidden: { opacity: 0, y: 46, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.75, ease: EASE } },
};
// Images unmask upward from behind their own frame.
const unmask = {
  hidden: { clipPath: 'inset(14% 0% 0% 0%)', scale: 1.08 },
  show: { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, transition: { duration: 1.05, ease: EASE } },
};
// Words of a headline swing up one after another.
const wordUp = {
  hidden: { opacity: 0, y: '0.9em', rotateX: -55 },
  show: { opacity: 1, y: '0em', rotateX: 0, transition: { duration: 0.85, ease: EASE } },
};
// Panels wipe in from the side.
const wipeLeft = {
  hidden: { opacity: 0, x: -40, filter: 'blur(5px)' },
  show: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE } },
};
const wipeRight = {
  hidden: { opacity: 0, x: 40, filter: 'blur(5px)' },
  show: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE } },
};
// Small chips pop in.
const pop = {
  hidden: { opacity: 0, scale: 0.82 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 260, damping: 18 } },
};

const inView = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-70px' } };

const services = [
  { sym: '✦', title: '100% Pure Silk', text: 'Authentic & Certified' },
  { sym: '◫', title: 'Fast Delivery', text: 'Bengaluru 2 days · India 7 days' },
  { sym: '♢', title: 'Secure Payments', text: 'Trusted Checkout' },
  { sym: '↺', title: 'Easy Returns', text: 'Hassle Free' },
  { sym: '◌', title: 'Dedicated Support', text: "We're Here for You" },
];

const CATEGORY_TAGLINES = {
  'Kanjeevaram Silk': 'Royal Heritage',
  Bridal: 'For Your Big Day',
  Designer: 'Modern Grace',
  Cotton: 'Everyday Ease',
  'Tissue Silk': 'Light & Graceful',
};

const OCCASIONS = [
  { title: 'Festive Collection', text: 'Shine Brighter →' },
  { title: 'Wedding Collection', text: "For Life's Grand Moments →" },
  { title: 'Everyday Elegance', text: 'Grace in Daily Living →' },
  { title: 'Gifting Collection', text: 'A Gift of Tradition →' },
];

/** Badge text comes from real signals on the product, not decoration. */
function badgeFor(product, index) {
  if (discountPercent(product.price, product.mrp) > 0) return 'Sale';
  if (product.featured) return 'Bestseller';
  if (product.category === 'Bridal') return 'Wedding Edit';
  if (product.category === 'Cotton') return 'Classic';
  if (product.category === 'Designer') return 'Trending';
  if (index < 4) return 'New';
  return 'Festive';
}

// Warm panel tints derived from the live theme so the admin colour editor
// still drives this page instead of it being hardcoded beige.
const PANEL = 'color-mix(in srgb, var(--color-gold-2) 20%, var(--color-ivory))';
const PANEL_STRONG = 'color-mix(in srgb, var(--color-gold-2) 34%, var(--color-ivory))';

/** Headline whose words swing up in sequence. */
function WordReveal({ text, className = '' }) {
  return (
    <span className={className}>
      {text.split(' ').map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.06em] align-bottom">
          <motion.span variants={wordUp} className="inline-block">
            {word}
            {i < text.split(' ').length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Counts up to a number the first time it scrolls into view. */
function CountUp({ to, suffix = '' }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: '-60px' });

  useEffect(() => {
    if (!seen || !ref.current) return undefined;
    const node = ref.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.textContent = `${to}${suffix}`;
      return undefined;
    }
    const controls = animate(0, to, {
      duration: 1.6,
      ease: EASE,
      onUpdate: v => { node.textContent = `${Math.round(v)}${suffix}`; },
    });
    return () => controls.stop();
  }, [seen, to, suffix]);

  return <span ref={ref}>0{suffix}</span>;
}

/** Section heading with a gold sheen and an underline that draws itself in. */
function SectionHeading({ kicker, title, action }) {
  return (
    <motion.div
      variants={reveal}
      {...inView}
      className="as-in mb-[35px] flex items-center justify-between gap-4 sm:items-end"
    >
      <div>
        <motion.div variants={pop} className="mb-1.5 text-[10px] uppercase tracking-[0.28em] text-gold">
          {kicker}
        </motion.div>
        <h2 className="m-0 font-display text-[37px] font-medium leading-none sm:text-[42px] lg:text-[48px]">
          <span className="as-underline as-sheen">{title}</span>
        </h2>
      </div>
      {action}
    </motion.div>
  );
}

export default function Home() {
  const { featuredProducts, categories, allProducts, byCategory, loading } = useProducts();
  const { hero } = useHero();
  const { categoryImages, categories: managedCategories } = useCategorySettings();
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [quickView, setQuickView] = useState(null);
  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState([]);

  // Bring shoppers back to products they explored on a previous visit.
  useEffect(() => {
    if (!allProducts.length) return;
    try {
      const stored = JSON.parse(localStorage.getItem('ashu_recently_viewed_ids') || '[]');
      const ids = Array.isArray(stored) ? stored.filter(value => typeof value === 'string') : [];
      setRecentlyViewedProducts(ids
        .map(id => allProducts.find(product => product.id === id))
        .filter(Boolean)
        .slice(0, 4));
    } catch {
      setRecentlyViewedProducts([]);
    }
  }, [allProducts]);

  // Thin progress bar tracking how far down the page you are.
  const { scrollYProgress: pageProgress } = useScroll();
  const progress = useSpring(pageProgress, { stiffness: 120, damping: 28, restDelta: 0.001 });

  // The hero stays pinned while the rest of the page rises over it.
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const heroDim = useTransform(scrollYProgress, [0, 1], [0, 0.55]);
  const heroTextY = useTransform(scrollYProgress, [0, 1], ['0%', '38%']);
  const heroTextFade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  // Parallax for the two editorial images.
  const featureRef = useRef(null);
  const { scrollYProgress: featureProgress } = useScroll({ target: featureRef, offset: ['start end', 'end start'] });
  const featureY = useTransform(featureProgress, [0, 1], ['-7%', '7%']);

  const artisanRef = useRef(null);
  const { scrollYProgress: artisanProgress } = useScroll({ target: artisanRef, offset: ['start end', 'end start'] });
  const artisanY = useTransform(artisanProgress, [0, 1], ['-8%', '8%']);

  // The admin's saved category order drives the storefront tiles; product-derived
  // categories are only a fallback for older settings documents.
  const shownCategories = (managedCategories?.length ? managedCategories : categories)
    .filter(c => c !== 'All').slice(0, 6);
  const categoryFallbackImageIndexes = {
    'New Arrivals': 0,
    'Festive Wear': 6,
    Designer: 24,
    'Traditional Sarees': 42,
    'Mysore Silk': 83,
    'Kanjeevaram Silk': 115,
    Bridal: 48,
    Cotton: 72,
  };
  // The landing page shows the whole in-stock catalogue, featured ones first.
  const featuredIds = new Set(featuredProducts.map(p => p.id));
  const inStock = allProducts.filter(p => Number(p.stock ?? 0) > 0 || p.stockOnRequest);
  const orderedProducts = [
    ...inStock.filter(p => featuredIds.has(p.id)),
    ...inStock.filter(p => !featuredIds.has(p.id)),
  ];
  const featureList = activeFilter === 'All'
    ? orderedProducts
    : orderedProducts.filter(p => p.category === activeFilter || p.collection === activeFilter);
  const filterChips = ['All', ...shownCategories];
  const artFor = i => mediaUrl(allProducts[i % Math.max(allProducts.length, 1)] || {});

  const subscribe = async e => {
    e.preventDefault();
    setSubscribing(true);
    try {
      await createEnquiry({ type: 'newsletter', email });
      toast.success("You're on the Ashu Silks list");
      setEmail('');
    } catch {
      toast.error('Could not subscribe right now.');
    } finally {
      setSubscribing(false);
    }
  };

  const announcement = 'Delivered in 2 Working Days Within Bengaluru  ·  7 Working Days Across India  ·  100% Pure Silk  ·  Easy Returns  ·  ';

  return (
    <>
      {/* Scroll progress */}
      <motion.div
        className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-gold"
        style={{ scaleX: progress }}
      />

      {/* Announcement marquee */}
      <div className="overflow-hidden bg-ink py-[10px]">
        <div className="as-marquee-track text-[9px] uppercase tracking-[0.18em] text-ivory/90 sm:text-[11px]">
          <span>{announcement.repeat(3)}</span>
          <span>{announcement.repeat(3)}</span>
        </div>
      </div>

      {/* HERO — pinned; the page scrolls over it */}
      <section
        ref={heroRef}
        className="sticky top-0 z-0 grid min-h-[620px] items-end overflow-hidden bg-wine-3 sm:min-h-[640px] lg:min-h-[680px]"
      >
        <div className="absolute inset-0">
          <motion.div className="h-full w-full" style={{ scale: heroScale }}>
            <div className="as-kenburns h-full w-full">
              <ProductMedia url={hero.url} imageIndex={hero.imageIndex ?? 0} priority imageWidth={1600} sizes="100vw" poster="/products/maroon-bandhani-zari-01.jpg" />
            </div>
          </motion.div>
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(20,15,11,.78) 0%, rgba(20,15,11,.30) 50%, rgba(20,15,11,.15) 100%)',
            }}
          />
          <motion.div className="absolute inset-0 bg-wine-3" style={{ opacity: heroDim }} />

          {/* Ambient gold orbs */}
          <div className="as-drift pointer-events-none absolute -right-16 top-16 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
          <div
            className="as-float pointer-events-none absolute bottom-24 right-1/3 h-32 w-32 rounded-full bg-gold-2/10 blur-2xl"
            style={{ animationDelay: '1.2s' }}
          />
        </div>

        <div className="container relative z-[2]">
          <motion.div
            className="max-w-[520px] pb-[76px] pt-[70px] text-white lg:pb-[78px] lg:pt-[90px]"
            variants={stagger} initial="hidden" animate="show"
            style={{ y: heroTextY, opacity: heroTextFade }}
          >
            <motion.div variants={pop} className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-2">
              {hero.eyebrow || 'Pure Heritage · Modern Grace'}
            </motion.div>

            <motion.h1
              variants={staggerFast}
              className="my-[21px] mb-[25px] font-display text-[clamp(3.75rem,8vw,6.5rem)] font-medium leading-[0.79] tracking-[-0.03em]"
              style={{ perspective: 800 }}
            >
              <WordReveal text={hero.headline || 'More Than'} className="block" />
              <WordReveal text={hero.headlineAccent || 'A Saree'} className="block text-gold-2" />
            </motion.h1>

            <motion.p variants={fadeUp} className="max-w-[390px] text-[13px] leading-[1.8] text-white/[0.82] sm:text-[15px]">
              {hero.subtext ||
                "A legacy of exquisite weaves and thoughtful craftsmanship, created for life's most beautiful moments."}
            </motion.p>

            <motion.div variants={fadeUp} className="mt-7">
              <Link
                to="/products"
                className="as-shine group inline-flex items-center gap-[18px] rounded-[4px] border border-white/30 bg-white px-5 py-[14px] text-[12px] font-semibold text-ink transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,.2)]"
              >
                Explore Collection
                <span className="transition-transform duration-300 group-hover:translate-x-1.5">→</span>
              </Link>
            </motion.div>
          </motion.div>

          <div className="absolute inset-x-0 bottom-6 z-[2] flex items-center justify-between text-[8px] uppercase tracking-[0.24em] text-white/80 sm:text-[10px]">
            <span>Tradition &nbsp;|&nbsp; Craftsmanship &nbsp;|&nbsp; Timeless Beauty</span>
            <span className="as-cue hidden text-white/70 sm:block"><ChevronDown size={16} /></span>
          </div>
        </div>
      </section>

      {/* Everything below rides over the pinned hero as one sheet. */}
      <div className="relative z-10 -mt-8 rounded-t-[28px] bg-ivory shadow-[0_-30px_60px_-20px_rgba(20,15,11,.45)] sm:-mt-10 sm:rounded-t-[36px]">
        {/* SERVICE BAR */}
        <div className="overflow-hidden rounded-t-[28px] border-b border-ink/[0.14] bg-paper sm:rounded-t-[36px]">
          <motion.div
            variants={staggerFast} {...inView}
            className="container flex overflow-x-auto py-[17px] sm:py-6 md:grid md:grid-cols-5 md:overflow-visible"
          >
            {services.map((s, i) => (
              <motion.div
                key={s.title}
                variants={pop}
                className={`group flex min-w-[150px] items-center justify-center gap-[13px] px-[18px] py-[3px] sm:min-w-[170px] md:min-w-0 ${
                  i < services.length - 1 ? 'border-r border-ink/[0.14]' : ''
                }`}
              >
                <div className="font-display text-[22px] text-gold transition-transform duration-500 group-hover:rotate-[18deg] group-hover:scale-110 sm:text-[28px]">
                  {s.sym}
                </div>
                <div>
                  <b className="block text-[12px] font-semibold text-ink">{s.title}</b>
                  <span className="mt-1 block text-[10px] text-muted">{s.text}</span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* CATEGORIES */}
        {shownCategories.length > 0 && (
          <section className="py-[68px] lg:py-[92px]">
            <div className="container">
              <SectionHeading
                kicker="Explore Our Weaves"
                title="Signature Collections"
                action={
                  <Link
                    to="/products"
                    className="group shrink-0 text-[10px] underline underline-offset-[5px] sm:text-[12px]"
                  >
                    View all <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                }
              />

              <motion.div
                className="grid grid-cols-3 gap-x-2 gap-y-[25px] sm:gap-x-3 sm:gap-y-[30px] md:grid-cols-6 md:gap-[26px]"
                variants={stagger} {...inView}
              >
                {shownCategories.map(cat => (
                  <motion.div key={cat} variants={reveal}>
                    <Link to={`/products/${encodeURIComponent(cat)}`} className="group block text-center">
                      <div className="as-ring mx-auto aspect-square w-[88px] overflow-hidden rounded-full shadow-[0_9px_30px_rgba(49,35,22,.09)] transition-all duration-[450ms] group-hover:-translate-y-[6px] group-hover:shadow-[0_18px_38px_rgba(49,35,22,.22)] sm:w-[105px] lg:w-[126px]">
                        <div className="h-full w-full transition-transform duration-[700ms] ease-out group-hover:scale-110">
                          <ProductMedia url={categoryImages?.[cat] || mediaUrl(byCategory[cat]?.[0] || {})} imageIndex={byCategory[cat]?.[0]?.imageIndexes?.[0] ?? byCategory[cat]?.[0]?.imageIndex ?? categoryFallbackImageIndexes[cat] ?? 0} imageWidth={480} sizes="(min-width: 1024px) 126px, (min-width: 640px) 105px, 88px" />
                        </div>
                      </div>
                      <h3 className="mb-1 mt-3.5 text-[11px] font-medium text-ink transition-colors group-hover:text-gold sm:text-[13px]">
                        {cat}
                      </h3>
                      <p className="m-0 text-[8px] text-muted sm:text-[10px]">{CATEGORY_TAGLINES[cat] || 'Handpicked'}</p>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </section>
        )}

        {/* FEATURE PANEL */}
        <section ref={featureRef} className="pb-[68px] pt-0 lg:pb-[92px]">
          <div className="container">
            <motion.div
              variants={stagger} {...inView}
              className="grid overflow-hidden rounded-[18px] shadow-[var(--shadow-lift)] md:grid-cols-[1.2fr_0.8fr]"
            >
              <motion.div variants={unmask} className="min-h-[280px] overflow-hidden sm:min-h-[360px] md:min-h-[420px]">
                <motion.div className="h-[114%] w-full" style={{ y: featureY }}>
                  <ProductMedia url={artFor(1)} imageIndex={allProducts[1]?.imageIndex ?? allProducts[1]?.imageIndexes?.[0] ?? 6} imageWidth={1200} sizes="(min-width: 768px) 60vw, 100vw" />
                </motion.div>
              </motion.div>
              <motion.div
                variants={wipeRight}
                className="flex flex-col justify-center px-[22px] py-[38px] sm:px-7 sm:py-11 md:px-14 md:py-[70px]"
                style={{ background: PANEL }}
              >
                <div className="text-[10px] uppercase tracking-[0.28em] text-gold">The Wedding Edit</div>
                <h2 className="mb-5 mt-3 font-display text-[45px] font-medium leading-[0.92] text-ink sm:text-[50px] lg:text-[58px]">
                  Sarees for
                  <br />
                  your forever.
                </h2>
                <p className="max-w-[460px] text-[14px] leading-[1.8] text-muted">
                  Heirloom-worthy silk, luminous zari and distinctive colours curated for weddings, rituals and the
                  celebrations that become stories.
                </p>
                <Link
                  to="/products/Bridal"
                  className="as-shine group mt-[14px] inline-flex w-fit items-center gap-[18px] rounded-[4px] bg-ink px-5 py-[14px] text-[12px] font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,.25)]"
                >
                  Discover the Edit
                  <span className="transition-transform duration-300 group-hover:translate-x-1.5">→</span>
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* LATEST PHOTO DROP */}
        <section className="pb-[68px] lg:pb-[92px]">
          <div className="container">
            <SectionHeading
              kicker="Latest Studio Drop"
              title="New From Ashu Silks"
              action={
                <Link to="/products" className="group shrink-0 text-[10px] underline underline-offset-[5px] sm:text-[12px]">
                  Shop all <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </Link>
              }
            />

            <motion.div
              variants={staggerFast}
              {...inView}
              className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-5"
            >
              {[
                {
                  name: 'Royal Pink Embroidered Saree',
                  colour: 'Royal Pink',
                  occasion: 'Festive · Party',
                  description: 'Rich royal-pink saree with delicate metallic floral border embroidery and a subtle textured body.',
                  images: [
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/264af34e-9e36-4814-ae6c-43309e9b4100.jpg',
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/12a71967-8ee2-4c5b-9b56-2827fdb9df1b.jpg',
                  ],
                },
                {
                  name: 'Parrot Green & Turquoise Woven Saree',
                  colour: 'Parrot Green · Turquoise',
                  occasion: 'Festive · Wedding',
                  description: 'Fresh parrot-green body paired with a luminous turquoise woven pallu, multicolour motifs and statement tassels.',
                  images: [
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/bcd23f30-7400-43ed-a774-5827504dd302.jpg',
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/2f5fb184-9bfb-408d-abbc-4367b678e803.jpg',
                  ],
                },
                {
                  name: 'Purple Bird Motif Saree',
                  colour: 'Deep Purple',
                  occasion: 'Festive · Party',
                  description: 'Deep purple saree with distinctive bird-and-branch motifs, silver wave-pattern borders and matching tassel detailing.',
                  images: [
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/1453d140-8d0a-45b6-ad0f-45cb51f91153.jpg',
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/d9c20d0d-237a-4d0f-867c-1e4c8873b838.jpg',
                  ],
                },
                {
                  name: 'Midnight Blue & Black Embroidered Saree',
                  colour: 'Midnight Blue · Black',
                  occasion: 'Festive · Evening',
                  description: 'Dark blue-black saree featuring dense floral and paisley embroidery with ornate repeating border panels.',
                  images: [
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/efd54812-6781-4aa2-b425-306c67f08781.jpg',
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/7cfdbad4-b630-4aac-8807-60d1eacf47b4.jpg',
                  ],
                },
                {
                  name: 'Deep Purple Bird Motif Saree',
                  colour: 'Deep Purple',
                  occasion: 'Festive · Special Occasions',
                  description: 'A rich deep-purple saree with a bird motif, silver geometric border and hand-finished purple tassels.',
                  images: [
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/76f04c99-31d4-4a33-84d8-ae98680edd36.jpg',
                    'https://d2ol7oe51mr4n9.cloudfront.net/user_35mtirXTBJzeOp1GtU8b1ixSM0D/d141a9fb-d565-43c1-948c-dc6d2378c680.jpg',
                  ],
                },
              ].map((p, i) => (
                <motion.div key={p.name} variants={reveal} className="group overflow-hidden rounded-[12px] border border-ink/[0.08] bg-paper shadow-[0_12px_32px_-22px_rgba(20,15,11,.4)] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_44px_-24px_rgba(20,15,11,.55)]">
                  <Link to="/products" className="block">
                    <div className="relative aspect-[3/4] overflow-hidden bg-[#f6f0e6]">
                      <img src={p.images[0]} alt={p.name} className="absolute inset-0 h-full w-full object-cover transition-all duration-700 group-hover:scale-[1.03] group-hover:opacity-0" loading="lazy" decoding="async" />
                      <img src={p.images[1]} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 group-hover:scale-[1.03] group-hover:opacity-100" loading="lazy" decoding="async" fetchPriority="low" />
                      <span className="absolute left-3 top-3 rounded-full bg-wine px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.16em] text-white">New</span>
                      <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.12em] text-ink backdrop-blur-sm">Studio Photo</span>
                    </div>
                    <div className="p-3.5 sm:p-4">
                      <h3 className="m-0 font-display text-[18px] font-medium leading-[1.05] text-ink sm:text-[20px]">{p.name}</h3>
                      <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-gold">{p.colour}</p>
                      <p className="mt-2 text-[10px] leading-[1.55] text-muted">{p.description}</p>
                      <div className="mt-3 flex items-center justify-between border-t border-ink/[0.08] pt-3 text-[9px] uppercase tracking-[0.1em] text-muted">
                        <span>{p.occasion}</span>
                        <span className="text-ink transition-transform duration-300 group-hover:translate-x-1">View →</span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* RETURNING SHOPPERS: resume product discovery without searching again. */}
        {recentlyViewedProducts.length > 0 && (
          <section className="pb-[54px] pt-4 lg:pb-[72px]" aria-labelledby="recently-viewed-heading">
            <div className="container">
              <SectionHeading
                kicker="Pick up where you left off"
                title="Recently Viewed"
                action={
                  <Link to="/products" className="group shrink-0 text-[10px] underline underline-offset-[5px] sm:text-[12px]">
                    Browse all <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                }
              />
              <motion.div
                variants={staggerFast}
                {...inView}
                className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
              >
                {recentlyViewedProducts.map(product => (
                  <LuxuryProductCard
                    key={product.id}
                    product={product}
                    badge="Recently viewed"
                    onQuickView={setQuickView}
                  />
                ))}
              </motion.div>
            </div>
          </section>
        )}

        {/* ALL PRODUCTS */}
        {(loading || orderedProducts.length > 0) && (
          <section className="pb-[68px] pt-5 lg:pb-[92px]">
            <div className="container">
              <SectionHeading
                kicker="Handpicked Just For You"
                title="The Collection"
                action={
                  <Link
                    to="/products"
                    className="group shrink-0 text-[10px] underline underline-offset-[5px] sm:text-[12px]"
                  >
                    View all <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                }
              />

              {/* Filter the grid without leaving the page */}
              {!loading && filterChips.length > 2 && (
                <motion.div variants={reveal} {...inView} className="scrollbar-hide -mx-4 mb-7 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                  {filterChips.map(chip => {
                    const count = chip === 'All'
                      ? orderedProducts.length
                      : orderedProducts.filter(p => p.category === chip).length;
                    const isActive = activeFilter === chip;
                    return (
                      <button
                        key={chip}
                        onClick={() => setActiveFilter(chip)}
                        aria-pressed={isActive}
                        className={`relative shrink-0 rounded-full px-4 py-2 text-[11px] font-medium tracking-[0.06em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                          isActive ? 'text-white' : 'text-muted hover:text-ink'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="filter-pill"
                            className="absolute inset-0 rounded-full bg-wine"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          />
                        )}
                        <span className="relative z-[1]">
                          {chip} <span className={isActive ? 'text-white/60' : 'text-muted/60'}>{count}</span>
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}

              {loading ? (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
                </div>
              ) : (
                <motion.div
                  // Re-keying on the filter replays the stagger, so switching
                  // categories reads as the grid rebuilding itself.
                  key={activeFilter}
                  className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4"
                  variants={staggerFast}
                  initial="hidden"
                  animate="show"
                >
                  {featureList.map((p, i) => (
                    <LuxuryProductCard key={p.id} product={p} badge={badgeFor(p, i)} onQuickView={setQuickView} />
                  ))}
                </motion.div>
              )}

              {!loading && featureList.length === 0 && (
                <p className="rounded-[12px] border border-dashed border-ink/15 bg-paper py-12 text-center text-[13px] text-muted">
                  Nothing in {activeFilter} just yet.
                </p>
              )}
            </div>
          </section>
        )}

        {/* ARTISAN */}
        <section ref={artisanRef} className="overflow-hidden bg-ink text-ivory">
          <motion.div variants={stagger} {...inView} className="grid md:grid-cols-2">
            <motion.div variants={unmask} className="min-h-[280px] overflow-hidden sm:min-h-[360px] md:min-h-[520px]">
              <motion.div className="h-[116%] w-full" style={{ y: artisanY }}>
                <ProductMedia url={artFor(2)} imageIndex={allProducts[2]?.imageIndex ?? allProducts[2]?.imageIndexes?.[0] ?? 42} imageWidth={1200} sizes="(min-width: 768px) 50vw, 100vw" />
              </motion.div>
            </motion.div>
            <motion.div
              variants={wipeLeft}
              className="flex flex-col justify-center px-[22px] py-11 sm:px-10 md:px-[70px] md:py-[70px]"
            >
              <div className="text-[10px] uppercase tracking-[0.28em] text-gold-2">The Art Behind Every Saree</div>
              <h2 className="mb-[23px] mt-2.5 font-display text-[45px] font-medium leading-[0.9] sm:text-[50px] lg:text-[64px]">
                Crafted by
                <br />
                Generations
              </h2>
              <p className="max-w-[470px] text-[14px] leading-[1.85] text-ivory/75">
                From the looms of India to your special moments, every Ashu Silks saree carries the legacy of skilled
                artisans, time-honoured techniques and a deep love for tradition.
              </p>
              <div className="mt-[38px] grid grid-cols-3 gap-2.5 border-t border-white/[0.16] pt-[27px] sm:gap-6">
                <div>
                  <strong className="block font-display text-[25px] font-medium sm:text-[32px]">
                    <CountUp to={100} suffix="+" />
                  </strong>
                  <span className="text-[8px] text-ivory/60 sm:text-[10px]">Artisans</span>
                </div>
                <div>
                  <strong className="block font-display text-[25px] font-medium sm:text-[32px]">
                    <CountUp to={50} suffix="+" />
                  </strong>
                  <span className="text-[8px] text-ivory/60 sm:text-[10px]">Unique Designs</span>
                </div>
                <div>
                  <strong className="block font-display text-[25px] font-medium sm:text-[32px]">A Timeless</strong>
                  <span className="text-[8px] text-ivory/60 sm:text-[10px]">Legacy</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* OCCASIONS */}
        <section className="py-[68px] lg:py-[92px]">
          <div className="container">
            <SectionHeading kicker="Drape It Your Way" title="Collections for Every Occasion" />
            <motion.div
              className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-[18px]"
              variants={stagger} {...inView}
            >
              {OCCASIONS.map((o, i) => (
                <motion.div key={o.title} variants={reveal}>
                  <Link
                    to={shownCategories[i] ? `/products/${encodeURIComponent(shownCategories[i])}` : '/products'}
                    className="as-lift group relative block aspect-[1.05] overflow-hidden rounded-[12px]"
                  >
                    <div className="h-full w-full transition-transform duration-[700ms] ease-out group-hover:scale-[1.08]">
                      <ProductMedia url={artFor(i + 3)} imageIndex={allProducts[(i + 3) % Math.max(allProducts.length, 1)]?.imageIndex ?? allProducts[(i + 3) % Math.max(allProducts.length, 1)]?.imageIndexes?.[0] ?? [0, 24, 48, 72][i] ?? 0} sizes="(min-width: 768px) 25vw, 50vw" />
                    </div>
                    <span className="absolute inset-0 bg-gradient-to-t from-black/[0.65] to-transparent to-[60%] transition-opacity duration-300 group-hover:from-black/[0.78]" />
                    <div className="absolute bottom-5 left-5 z-[2] text-white transition-transform duration-[450ms] ease-out group-hover:-translate-y-1">
                      <h3 className="m-0 mb-[3px] font-display text-[22px] font-medium sm:text-[27px]">{o.title}</h3>
                      <p className="m-0 text-[10px] tracking-[0.08em] text-white/80">
                        <span className="inline-block transition-transform duration-300 group-hover:translate-x-1.5">
                          {o.text}
                        </span>
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* NEWSLETTER */}
        <motion.div variants={reveal} {...inView} className="py-[42px]" style={{ background: PANEL_STRONG }}>
          <div className="container flex flex-col items-start justify-between gap-[30px] md:flex-row md:items-center">
            <div>
              <div className="font-display text-[32px] text-ink sm:text-[38px]">Join Our Journey</div>
              <div className="mt-1 text-[12px] text-muted">
                Subscribe for exclusive updates, new arrivals and special offers.
              </div>
            </div>
            <form
              className="flex w-full border border-black/[0.08] bg-white transition-shadow duration-300 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-gold)_30%,transparent)] md:w-[520px]"
              onSubmit={subscribe}
            >
              <input
                className="w-full min-w-0 flex-1 bg-white px-4 py-3.5 text-[14px] outline-none"
                type="email"
                required
                placeholder="Enter your email address"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
              <button
                className="as-shine group shrink-0 bg-gold px-[22px] text-[13px] font-semibold text-white transition-colors hover:brightness-110"
                disabled={subscribing}
              >
                {subscribing ? '...' : (
                  <>
                    Subscribe <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </div>

      <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />

      <motion.a
        href={`https://wa.me/${storeInfo.whatsapp}`}
        target="_blank"
        rel="noreferrer"
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 1.1, type: 'spring', stiffness: 220, damping: 16 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-5 right-5 z-[60] grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg"
        aria-label="WhatsApp enquiry"
      >
        <MessageCircle size={26} />
      </motion.a>
    </>
  );
}