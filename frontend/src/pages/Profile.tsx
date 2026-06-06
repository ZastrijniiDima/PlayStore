import { useEffect, useState } from 'react';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { formatCurrency } from '../lib/format';
import { defaultAvatar, getGameImages, getGameTitle } from '../lib/types';
import type { User } from '../lib/types';

const defaultBanner = 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1800&q=80';

const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<User | null>(user);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [profileDescription, setProfileDescription] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const response = await api.get('/users/me');
      setProfile(response.data);
      setAvatarUrl(response.data.avatarUrl || '');
      setBannerUrl(response.data.bannerUrl || '');
      setProfileDescription(response.data.profileDescription || '');
    };

    loadProfile();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await api.patch('/users/me', { avatarUrl, bannerUrl, profileDescription });
      setProfile((current) => ({ ...(current || response.data), ...response.data }));
      setMessage('Profil actualizat.');
    } catch {
      setError('Profilul nu a putut fi actualizat.');
    } finally {
      setLoading(false);
    }
  };

  if (!profile) {
    return <div className="steam-panel p-8 text-[#8f98a0]">Se încarcă profilul...</div>;
  }

  const library = profile.libraryItems || [];
  const orders = profile.orders || [];
  const wishlist = profile.wishlistItems || [];
  const friends = profile.friends || [];
  const achievements = profile.achievements || [];
  const nextLevelXp = Math.max(100, profile.accountLevel * 500);
  const xpPercent = Math.min(100, Math.round((profile.experience / nextLevelXp) * 100));

  return (
    <section className="space-y-6">
      <div className="steam-panel overflow-hidden">
        <div className="relative min-h-[300px]">
          <ProductImage src={profile.bannerUrl || defaultBanner} alt="Banner profil" className="absolute inset-0 h-full w-full opacity-60" decorative />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16202d] via-[#16202d]/50 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 flex flex-col gap-5 p-6 md:flex-row md:items-end md:justify-between lg:p-8">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
              <ProductImage src={profile.avatarUrl || defaultAvatar} alt={profile.nickname} className="h-24 w-24 shrink-0 border-4 border-[#66c0f4]/40 sm:h-32 sm:w-32" />
              <div className="min-w-0">
                <h1 className="truncate text-3xl font-black text-white sm:text-4xl">{profile.nickname}</h1>
                <p className="mt-2 max-w-2xl break-words text-[#c7d5e0]">{profile.profileDescription || 'Nici o descriere publică adăugată încă.'}</p>
              </div>
            </div>
            <div className="bg-[#0e1722]/90 p-4 text-right">
              <div className="text-sm uppercase tracking-widest text-[#8f98a0]">Nivel</div>
              <div className="text-4xl font-black text-[#66c0f4]">{profile.accountLevel}</div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 border-t border-[#66c0f4]/10 bg-[#0e1722] p-5 md:grid-cols-4">
          <div><div className="text-2xl font-black text-white">{library.length}</div><div className="text-sm text-[#8f98a0]">Jocuri în bibliotecă</div></div>
          <div><div className="text-2xl font-black text-white">{wishlist.length}</div><div className="text-sm text-[#8f98a0]">Favorite</div></div>
          <div><div className="text-2xl font-black text-white">{friends.length}</div><div className="text-sm text-[#8f98a0]">Prieteni</div></div>
          <div>
            <div className="flex justify-between text-sm"><span>XP</span><span>{profile.experience}/{nextLevelXp}</span></div>
            <div className="mt-2 h-3 bg-[#16202d]"><div className="h-full bg-[#66c0f4]" style={{ width: `${xpPercent}%` }} /></div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <form onSubmit={handleSubmit} className="steam-panel p-6">
          <h2 className="text-xl font-black uppercase text-white">Editare profil</h2>
          <div className="mt-5 space-y-4">
            <div>
              <label className="text-sm font-bold uppercase text-[#8f98a0]">Avatar URL</label>
              <input value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" placeholder="https://..." />
            </div>
            <div>
              <label className="text-sm font-bold uppercase text-[#8f98a0]">Banner URL</label>
              <input value={bannerUrl} onChange={(event) => setBannerUrl(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" placeholder="https://..." />
            </div>
            <div>
              <label className="text-sm font-bold uppercase text-[#8f98a0]">Descriere profil</label>
              <textarea value={profileDescription} onChange={(event) => setProfileDescription(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" rows={5} maxLength={500} />
            </div>
            {message && <p className="text-sm font-bold text-[#a4d007]">{message}</p>}
            {error && <p className="text-sm font-bold text-red-300">{error}</p>}
            <button disabled={loading} className="steam-button w-full px-5 py-3 disabled:opacity-60">{loading ? 'Se salvează...' : 'Salvează profilul'}</button>
          </div>
        </form>

        <div className="space-y-6">
          <section className="steam-panel p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black uppercase text-white">Portofel</h2>
              <a href="/wallet" className="text-sm font-bold text-[#66c0f4]">Deschide</a>
            </div>
            <div className="mt-4 text-3xl font-black text-[#a4d007]">{formatCurrency(profile.wallet?.balance || 0)}</div>
          </section>

          <section id="library" className="steam-panel p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-black uppercase text-white">Biblioteca utilizatorului</h2>
              <span className="text-sm text-[#8f98a0]">{library.length} jocuri</span>
            </div>
            <div className="grid gap-3">
              {library.slice(0, 8).map((item) => (
                <div key={item.id} className="grid grid-cols-[96px_1fr_auto] items-center gap-4 bg-[#0e1722] p-3">
                  <ProductImage src={getGameImages(item.game)[0]} alt={getGameTitle(item.game)} className="h-14" />
                  <div>
                    <div className="font-bold text-white">{getGameTitle(item.game)}</div>
                    <div className="text-xs text-[#8f98a0]">Cumpărat la {new Date(item.purchasedAt).toLocaleDateString('ro-MD')}</div>
                  </div>
                  <div className="text-right text-sm text-[#8f98a0]">{Math.round(item.playTime / 60)} ore</div>
                </div>
              ))}
              {library.length === 0 && <p className="text-[#8f98a0]">Biblioteca este goală.</p>}
            </div>
          </section>

          <section className="steam-panel p-6">
            <h2 className="text-xl font-black uppercase text-white">Istoric cumpărături</h2>
            <div className="mt-4 grid gap-3">
              {orders.slice(0, 8).map((order) => (
                <div key={order.id} className="bg-[#0e1722] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-white">Comanda #{order.id.slice(0, 8)}</div>
                      <div className="text-xs text-[#8f98a0]">{new Date(order.createdAt).toLocaleString('ro-MD')} · {order.status}</div>
                    </div>
                    <div className="font-black text-[#a4d007]">{formatCurrency(order.totalAmount)}</div>
                  </div>
                </div>
              ))}
              {orders.length === 0 && <p className="text-[#8f98a0]">Nu există cumpărături încă.</p>}
            </div>
          </section>

          <section id="wishlist" className="steam-panel p-6">
            <h2 className="text-xl font-black uppercase text-white">Favorite</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {wishlist.slice(0, 12).map((item) => <span key={item.id} className="bg-[#0e1722] px-3 py-2 text-sm text-[#c7d5e0]">{getGameTitle(item.game)}</span>)}
              {wishlist.length === 0 && <p className="text-[#8f98a0]">Nu ai jocuri favorite încă.</p>}
            </div>
          </section>

          <section className="steam-panel p-6">
            <h2 className="text-xl font-black uppercase text-white">Prieteni</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {friends.slice(0, 12).map((friend) => <a key={friend.id} href={`/users/${friend.id}`} className="max-w-full truncate bg-[#0e1722] px-3 py-2 text-sm text-[#c7d5e0]">{friend.nickname}</a>)}
              {friends.length === 0 && <p className="text-[#8f98a0]">Nu ai prieteni adaugati inca.</p>}
            </div>
          </section>

          <section id="achievements" className="steam-panel p-6">
            <h2 className="text-xl font-black uppercase text-white">Achievements</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {achievements.map((entry) => (
                <div key={entry.id} className="bg-[#0e1722] p-4">
                  <div className="font-bold text-white">{entry.achievement.name}</div>
                  <div className="mt-1 text-sm text-[#8f98a0]">{entry.achievement.description}</div>
                  <div className="mt-2 text-xs font-bold text-[#a4d007]">{entry.completedAt ? 'Deblocat' : `${entry.progress} progres`}</div>
                </div>
              ))}
              {achievements.length === 0 && <p className="text-[#8f98a0]">Achievements pregatite pentru activitatea ta.</p>}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
};

export default Profile;
