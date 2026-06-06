import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { clearCart, getCart, getCartTotals, removeCartItem, updateCartItemQuantity } from '../lib/cart';
import type { CartItem } from '../lib/cart';
import { formatCurrency } from '../lib/format';

const Cart = () => {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    const syncCart = () => setCart(getCart());
    syncCart();
    window.addEventListener('storage', syncCart);
    window.addEventListener('cartchange', syncCart);
    return () => {
      window.removeEventListener('storage', syncCart);
      window.removeEventListener('cartchange', syncCart);
    };
  }, []);

  const totals = getCartTotals(cart);

  if (cart.length === 0) {
    return (
      <section className="steam-panel mx-auto max-w-2xl p-10 text-center">
        <h1 className="text-3xl font-black text-white">Coșul este gol</h1>
        <p className="mt-3 text-[#8f98a0]">Adaugă jocuri din magazin pentru a continua.</p>
        <Link to="/catalog" className="steam-button mt-8 inline-block px-6 py-3">Mergi la magazin</Link>
      </section>
    );
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <div className="steam-panel p-5">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Coș</p>
          <h1 className="mt-1 text-3xl font-black text-white">Jocuri selectate</h1>
        </div>

        {cart.map((item) => (
          <article key={item.gameId} className="steam-card grid grid-cols-[120px_1fr] gap-4 overflow-hidden p-3 md:grid-cols-[160px_1fr_auto]">
            <Link to={`/product/${item.slug}`}>
              <ProductImage src={item.image} alt={item.name} className="h-28" />
            </Link>
            <div className="min-w-0">
              <Link to={`/product/${item.slug}`} className="text-xl font-bold text-white hover:text-[#66c0f4]">{item.name}</Link>
              <div className="mt-1 text-sm text-[#8f98a0]">{item.developer}</div>
              <button onClick={() => removeCartItem(item.gameId)} className="mt-4 text-sm font-bold text-red-300 hover:text-red-200">Elimină</button>
            </div>
            <div className="flex items-center gap-3 md:flex-col md:items-end md:justify-center">
              <div className="inline-flex bg-[#0e1722]">
                <button onClick={() => updateCartItemQuantity(item.gameId, item.quantity - 1)} className="px-3 py-2 font-bold text-[#c7d5e0]">-</button>
                <span className="px-4 py-2 font-bold text-white">{item.quantity}</span>
                <button onClick={() => updateCartItemQuantity(item.gameId, item.quantity + 1)} className="px-3 py-2 font-bold text-[#c7d5e0]">+</button>
              </div>
              <div className="text-lg font-black text-white">{formatCurrency(item.price * item.quantity)}</div>
            </div>
          </article>
        ))}
      </div>

      <aside className="steam-panel h-fit p-6">
        <h2 className="text-xl font-black uppercase text-white">Sumar comandă</h2>
        <div className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-[#8f98a0]">Subtotal</span><span className="font-bold text-white">{formatCurrency(totals.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-[#8f98a0]">Livrare digitală</span><span className="font-bold text-[#a4d007]">Gratuit</span></div>
          <div className="flex justify-between border-t border-[#66c0f4]/10 pt-4 text-lg"><span className="text-white">Total</span><span className="font-black text-white">{formatCurrency(totals.total)}</span></div>
        </div>
        <Link to="/checkout" className="steam-green mt-6 block px-5 py-3 text-center font-black">Finalizează comanda</Link>
        <button onClick={clearCart} className="mt-3 w-full border border-[#66c0f4]/20 px-5 py-3 font-bold text-[#8f98a0] hover:text-white">Golește coșul</button>
      </aside>
    </section>
  );
};

export default Cart;
