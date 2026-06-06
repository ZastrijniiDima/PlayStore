import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { clearCart, getCart, getCartTotals } from '../lib/cart';
import type { CartItem } from '../lib/cart';
import { formatCurrency } from '../lib/format';

const Checkout = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    promoCode: '',
  });

  useEffect(() => {
    const savedCart = getCart();
    if (savedCart.length === 0) {
      navigate('/cart');
      return;
    }

    setCart(savedCart);
    if (user) {
      setFormData((current) => ({
        ...current,
        customerName: user.nickname,
        customerEmail: user.email,
        customerPhone: user.phone || '',
      }));
    }
  }, [navigate, user]);

  const totals = getCartTotals(cart);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.post('/orders', {
        userId: user?.id,
        customerName: formData.customerName,
        customerEmail: formData.customerEmail,
        customerPhone: formData.customerPhone,
        promoCode: formData.promoCode || undefined,
        orderItems: cart.map((item) => ({ gameId: item.gameId, quantity: item.quantity })),
      });

      clearCart();
      navigate('/profile#library');
    } catch {
      setError('Comanda nu a putut fi finalizată.');
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) return null;

  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <form onSubmit={handleSubmit} className="steam-panel p-7">
        <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Checkout</p>
        <h1 className="mt-2 text-3xl font-black text-white">Finalizează achiziția</h1>
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Nume/Nickname</label>
            <input value={formData.customerName} onChange={(event) => setFormData({ ...formData, customerName: event.target.value })} className="steam-input mt-2 w-full px-4 py-3" required />
          </div>
          <div>
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Telefon</label>
            <input value={formData.customerPhone} onChange={(event) => setFormData({ ...formData, customerPhone: event.target.value })} className="steam-input mt-2 w-full px-4 py-3" required />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Email</label>
            <input type="email" value={formData.customerEmail} onChange={(event) => setFormData({ ...formData, customerEmail: event.target.value })} className="steam-input mt-2 w-full px-4 py-3" required />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Cod promoțional</label>
            <input value={formData.promoCode} onChange={(event) => setFormData({ ...formData, promoCode: event.target.value.toUpperCase() })} className="steam-input mt-2 w-full px-4 py-3" placeholder="WELCOME10" />
          </div>
        </div>
        {error && <p className="mt-5 bg-red-950/50 px-4 py-3 text-sm text-red-200">{error}</p>}
        <button disabled={loading} className="steam-green mt-6 w-full px-5 py-3 font-black disabled:opacity-60">
          {loading ? 'Se finalizează...' : 'Cumpără și adaugă în bibliotecă'}
        </button>
      </form>

      <aside className="steam-panel h-fit p-6">
        <h2 className="text-xl font-black uppercase text-white">Jocuri</h2>
        <div className="mt-4 max-h-[360px] space-y-3 overflow-auto">
          {cart.map((item) => (
            <div key={item.gameId} className="grid grid-cols-[64px_1fr] gap-3 bg-[#0e1722] p-3">
              <ProductImage src={item.image} alt={item.name} className="h-16" />
              <div className="min-w-0">
                <div className="truncate font-bold text-white">{item.name}</div>
                <div className="text-xs text-[#8f98a0]">{item.quantity} licență</div>
                <div className="mt-1 font-bold text-[#a4d007]">{formatCurrency(item.price * item.quantity)}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 border-t border-[#66c0f4]/10 pt-4">
          <div className="flex justify-between text-lg font-black text-white"><span>Total</span><span>{formatCurrency(totals.total)}</span></div>
        </div>
        <Link to="/cart" className="mt-4 block text-center text-sm font-bold text-[#66c0f4] hover:text-white">Înapoi la coș</Link>
      </aside>
    </section>
  );
};

export default Checkout;
