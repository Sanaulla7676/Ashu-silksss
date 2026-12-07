import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, BadgeCheck, Truck, MessageCircle } from 'lucide-react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import toast from 'react-hot-toast';
import ProductMedia from './ProductMedia';
import { money, mediaUrl, discountPercent } from '../utils';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import { flyProductToCart } from '../utils/cartAnimation';

export default function ProductCard({ product, priority = false }) {
  const { addToCart } = useCart();
  const { addToWishlist, isInWishlist } = useWishlist();
  const discount = discountPercent(product.price, product.mrp);
  const wished = isInWishlist(product.id);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [7, -7]), { stiffness: 260, damping: 22 });
  const rotateY = useSpring(useTransform(px, [0, 1], [-7, 7]), { stiffness: 260, damping: 22 });
  const glareX = useTransform(px, v => `${v * 100}%`);
  const glareY = useTransform(py, v => `${v * 100}%`);

  const handleMove = e => {
    const rect = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width);
    py.set((e.clientY - rect.top) / rect.height);
  };
  const handleLeave = () => { px.set(0.5); py.set(0.5); };

  const handleAdd = e => {
    e.preventDefault();
    flyProductToCart(e.currentTarget, () => addToCart(product));
  };

  const handleWishlist = e => {
    e.preventDefault();
    addToWishlist(product.id);
    toast(wished ? 'Removed from wishlist' : 'Saved to wishlist', { icon: wished ? '💔' : '❤️' });
  };

  return (
    <motion.article
      data-cart-fly-card
      className="card-surface group relative overflow-hidden [transform-style:preserve-3d] [will-change:transform] hover:shadow-[0_20px_40px_-16px_rgba(0,0,0,0.28)]"
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <Link to={`/product/${product.id}`} className="block">
        <div data-cart-fly-image className="relative aspect-[3/4] overflow-hidden bg-ivory">
          <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]">
            <ProductMedia url={mediaUrl(product)} productName={product.name} colour={product.colour} imageIndex={product.imageIndex} priority={priority} imageWidth={priority ? 800 : 640} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" />
          </div>
          <motion.div
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{ background: useTransform([glareX, glareY], ([gx, gy]) => `radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.35), transparent 55%)`) }}
          />
          {discount > 0 && (
            <span className="absolute left-2 top-2 z-[2] rounded-sm bg-gold px-1.5 py-0.5 text-[0.68rem] font-bold text-white">{discount}% OFF</span>
          )}
          <button
            className="absolute right-2 top-2 z-[3] grid h-8 w-8 place-items-center rounded-full bg-white/95 text-ink/60 shadow-[var(--shadow-soft)] transition-colors hover:text-danger"
            onClick={handleWishlist}
            aria-label="Add to wishlist"
          >
            <Heart size={16} fill={wished ? 'var(--color-gold)' : 'none'} stroke={wished ? 'var(--color-gold)' : 'currentColor'} />
          </button>
          {!product.stockOnRequest && Number(product.stock ?? 0) > 0 && product.stock <= 2 && (
            <span className="absolute bottom-2 left-2 z-[2] rounded-sm bg-danger/90 px-1.5 py-0.5 text-[0.66rem] font-bold text-white">Only {product.stock} left</span>
          )}
        </div>

        <div className="p-3">
          <p className="mb-1 line-clamp-2 min-h-[2.5em] text-[0.86rem] font-medium text-ink">{product.name}</p>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.76rem] text-muted">
            <span className="truncate">{product.category}</span>
            {product.stockOnRequest
              ? <span className="font-medium text-wine">Availability on enquiry</span>
              : Number(product.stock ?? 0) > 0 && Number(product.stock ?? 0) <= 2
                ? <span className="font-semibold text-danger">Only {Number(product.stock)} left</span>
                : null}
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
            <b className="text-[1.05rem] font-bold text-ink">{product.priceOnRequest ? 'Price on request' : money(product.price)}</b>
            {!product.priceOnRequest && product.mrp > product.price && <s className="text-[0.8rem] text-muted">{money(product.mrp)}</s>}
            {!product.priceOnRequest && discount > 0 && <span className="text-[0.8rem] font-semibold text-success">{discount}% off</span>}
          </div>

          {product.featured && (
            <div className="mt-1 flex items-center gap-1 text-[0.72rem] font-bold text-wine">
              <BadgeCheck size={13} /> Ashu Assured
            </div>
          )}
          <div className="mt-1 flex items-center gap-1 text-[0.72rem] text-muted">
            <Truck size={12} /> Bengaluru in 2 days
          </div>
        </div>
      </Link>

      <div className="px-3 pb-3">
        {product.priceOnRequest ? (
          <Link to={`/product/${product.id}`} className="btn-primary w-full py-2! text-[0.78rem]!">
            <MessageCircle size={14} /> Enquire for price
          </Link>
        ) : (
          <button className="btn-primary w-full py-2! text-[0.78rem]!" onClick={handleAdd}>
            <ShoppingBag size={14} /> Add to Cart
          </button>
        )}
      </div>
    </motion.article>
  );
}
