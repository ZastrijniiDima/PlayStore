import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import api from '../lib/api';
import type { PublicUser } from '../lib/types';
import { defaultAvatar } from '../lib/types';

const defaultBanner = 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1800&q=80';

const PublicProfile = () => {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [message, setMessage] = useState('');

  const loadProfile = async () => {
    if (!id) return;
    const response = await api.get(`/users/${id}`);
    setProfile(response.data);
  };

  useEffect(() => {
    loadProfile();
  }, [id]);

  const addFriend = async () => {
    if (!profile) return;
    await api.post('/friends/request', { userId: profile.id });
    setMessage('Cererea de prietenie a fost trimisa.');
    await loadProfile();
  };

  const startChat = async () => {
    if (!profile) return;
    await api.post('/chat/direct', { userId: profile.id });
    setMessage('Conversatia a fost creata. O gasesti in Comunitate > Chat.');
  };

  if (!profile) return <div className="steam-panel p-8 text-[#8f98a0]">Se incarca profilul...</div>;

  return (
    <section className="space-y-6">
      <div className="steam-panel overflow-hidden">
        <div className="relative min-h-[300px]">
          <ProductImage src={profile.bannerUrl || defaultBanner} alt="Banner profil" className="absolute inset-0 h-full w-full opacity-60" decorative />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16202d] via-[#16202d]/50 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 flex flex-col gap-5 p-6 md:flex-row md:items-end md:justify-between">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
              <ProductImage src={profile.avatarUrl || defaultAvatar} alt={profile.nickname} className="h-24 w-24 shrink-0 border-4 border-[#66c0f4]/40 sm:h-32 sm:w-32" />
              <div className="min-w-0">
                <h1 className="truncate text-3xl font-black text-white sm:text-4xl">{profile.nickname}</h1>
                <p className="mt-2 max-w-2xl break-words text-[#c7d5e0]">{profile.profileDescription || 'Profil fara descriere publica.'}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {profile.relationship?.status !== 'ACCEPTED' && profile.relationship?.status !== 'SELF' && (
                <button onClick={addFriend} className="steam-green px-4 py-3 font-black">
                  {profile.relationship?.status === 'PENDING' ? 'Cerere trimisa' : 'Adauga prieten'}
                </button>
              )}
              {profile.relationship?.status === 'ACCEPTED' && <button onClick={startChat} className="steam-button px-4 py-3">Chat</button>}
            </div>
          </div>
        </div>
        <div className="grid gap-4 border-t border-[#66c0f4]/10 bg-[#0e1722] p-5 md:grid-cols-4">
          <div><div className="text-2xl font-black text-white">{profile.accountLevel}</div><div className="text-sm text-[#8f98a0]">Nivel profil</div></div>
          <div><div className="text-2xl font-black text-white">{profile.ownedGamesCount || 0}</div><div className="text-sm text-[#8f98a0]">Jocuri detinute</div></div>
          <div><div className="text-2xl font-black text-white">{profile.friends?.length || 0}</div><div className="text-sm text-[#8f98a0]">Prieteni</div></div>
          <div><div className="text-sm font-bold text-white">{profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('ro-MD') : '-'}</div><div className="text-sm text-[#8f98a0]">Data inregistrarii</div></div>
        </div>
      </div>

      {message && <div className="steam-panel p-4 text-sm font-bold text-[#a4d007]">{message}</div>}

      <section className="steam-panel p-6">
        <h2 className="text-xl font-black uppercase text-white">Prieteni</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(profile.friends || []).map((friend) => (
            <Link key={friend.id} to={`/users/${friend.id}`} className="flex min-w-0 items-center gap-3 bg-[#0e1722] p-3">
              <ProductImage src={friend.avatarUrl || defaultAvatar} alt={friend.nickname} className="h-11 w-11" />
              <div className="min-w-0">
                <div className="truncate font-bold text-white">{friend.nickname}</div>
                <div className="text-xs text-[#8f98a0]">Nivel {friend.accountLevel}</div>
              </div>
            </Link>
          ))}
          {(!profile.friends || profile.friends.length === 0) && <p className="text-[#8f98a0]">Lista de prieteni este publica, dar goala.</p>}
        </div>
      </section>
    </section>
  );
};

export default PublicProfile;
