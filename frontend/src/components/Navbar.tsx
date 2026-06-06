import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { getCart } from '../lib/cart';
import { defaultAvatar } from '../lib/types';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const syncCart = () => {
      const cartItems = getCart();
      setCartCount(cartItems.reduce((sum, item) => sum + item.quantity, 0));
    };

    syncCart();
    window.addEventListener('storage', syncCart);
    window.addEventListener('cartchange', syncCart);

    return () => {
      window.removeEventListener('storage', syncCart);
      window.removeEventListener('cartchange', syncCart);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    const loadUnread = async () => {
      const response = await api.get('/notifications/unread-count');
      setUnreadCount(response.data.count || 0);
    };

    loadUnread().catch(() => undefined);
    const timer = window.setInterval(() => loadUnread().catch(() => undefined), 15000);
    return () => window.clearInterval(timer);
  }, [user]);

  const links = [
    ['Magazin', '/'],
    ['Reduceri', '/catalog?discounted=true'],
    ['Biblioteca', '/profile#library'],
    ['Favorite', '/profile#wishlist'],
    ['Portofel', '/wallet'],
    ['Comunitate', '/community'],
    ['Cos', '/cart'],
    ['Suport', '/support'],
    ['Profil', '/profile'],
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#66c0f4]/10 bg-[#171a21]/95 backdrop-blur">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-3 px-4 py-3 lg:px-6 xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:items-center">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <Link to="/" className="flex min-w-0 shrink-0 items-center">
            <img src="/playstore-logo.svg" alt="PlayStore" className="h-10 w-40 object-contain object-left sm:h-11 sm:w-44" />
          </Link>

          <Link to="/cart" className="relative shrink-0 rounded bg-[#223246] px-3 py-2 text-sm font-semibold text-[#c7d5e0] xl:hidden">
            Cos
            {cartCount > 0 && <span className="ml-2 text-[#a4d007]">{cartCount}</span>}
          </Link>
        </div>

        <nav className="flex max-w-full snap-x gap-1 overflow-x-auto pb-1 text-xs font-semibold uppercase tracking-wide text-[#c7d5e0] md:flex-wrap md:overflow-visible md:pb-0 2xl:text-sm">
          {links.map(([label, href]) => (
            <Link key={label} to={href} className="snap-start whitespace-nowrap rounded px-2.5 py-2 transition hover:bg-[#223246] hover:text-white 2xl:px-3">
              {label}
              {label === 'Cos' && cartCount > 0 && <span className="ml-2 text-[#a4d007]">{cartCount}</span>}
              {label === 'Comunitate' && unreadCount > 0 && <span className="ml-2 text-[#a4d007]">{unreadCount}</span>}
            </Link>
          ))}
          {user?.role === 'ADMIN' && (
            <Link to="/admin" className="snap-start whitespace-nowrap rounded px-2.5 py-2 text-[#66c0f4] transition hover:bg-[#223246] 2xl:px-3">
              Admin
            </Link>
          )}
        </nav>

        <div className="flex min-w-0 flex-wrap items-center gap-2 xl:flex-nowrap xl:justify-end">
          {user ? (
            <>
              <Link to="/profile" className="min-w-0 max-w-full rounded bg-[#223246] px-3 py-2 text-sm font-semibold text-white sm:max-w-[16rem] xl:max-w-[13rem] 2xl:max-w-[16rem]">
                <span className="inline-flex min-w-0 max-w-full items-center gap-2">
                  <img src={user.avatarUrl || defaultAvatar} alt="" className="h-6 w-6 shrink-0 rounded object-cover" />
                  <span className="min-w-0 truncate">{user.nickname}</span>
                </span>
              </Link>
              <button onClick={logout} className="shrink-0 rounded border border-[#66c0f4]/20 px-3 py-2 text-sm font-semibold text-[#8f98a0] hover:text-white">
                Iesire
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="shrink-0 rounded border border-[#66c0f4]/20 px-3 py-2 text-sm font-semibold text-[#c7d5e0] hover:text-white">
                Autentificare
              </Link>
              <Link to="/register" className="steam-button shrink-0 rounded px-3 py-2 text-sm">
                Inregistrare
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
