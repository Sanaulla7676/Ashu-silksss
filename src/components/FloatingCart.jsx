import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../hooks/useCart';

export default function FloatingCart() {
  const { getItemCount } = useCart();
  const count = getItemCount();

  return (
    <Link
      to="/cart"
      data-floating-cart-target
      aria-label={`Open shopping cart, ${count} items`}
      title="Open shopping cart"
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-4 z-[75] grid h-[58px] w-[58px] place-items-center rounded-full border border-gold/70 bg-wine text-white shadow-[0_12px_34px_rgba(36,10,14,.32)] transition-transform duration-200 hover:scale-105 hover:bg-wine-2 active:scale-95 md:bottom-6 md:right-6 md:h-[62px] md:w-[62px]"
    >
      <ShoppingBag size={24} strokeWidth={1.8} />
      <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full border-2 border-ivory bg-gold px-1 text-[10px] font-extrabold leading-none text-ink">
        {count > 99 ? '99+' : count}
      </span>
    </Link>
  );
}
