import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import type { Notification, PublicUser } from '../lib/types';
import { defaultAvatar } from '../lib/types';

type FriendRow = {
  id: string;
  friend: PublicUser;
};

type FriendRequest = {
  id: string;
  requester: PublicUser;
};

type Conversation = {
  id: string;
  participants: Array<{ userId: string; user: PublicUser }>;
  messages: Array<{ id: string; body: string; createdAt: string; sender: PublicUser }>;
};

type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  sender: PublicUser;
};

const Community = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(params.get('tab') || 'friends');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicUser[]>([]);
  const [friends, setFriends] = useState<FriendRow[]>([]);
  const [pending, setPending] = useState<FriendRequest[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [status, setStatus] = useState('');

  const loadSocial = async () => {
    const [friendsResponse, pendingResponse, conversationsResponse, notificationsResponse] = await Promise.all([
      api.get('/friends'),
      api.get('/friends/pending'),
      api.get('/chat/conversations'),
      api.get('/notifications'),
    ]);
    setFriends(friendsResponse.data);
    setPending(pendingResponse.data);
    setConversations(conversationsResponse.data);
    setNotifications(notificationsResponse.data);
  };

  useEffect(() => {
    loadSocial();
    const timer = window.setInterval(loadSocial, 12000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setParams(activeTab === 'friends' ? {} : { tab: activeTab });
  }, [activeTab, setParams]);

  useEffect(() => {
    if (!activeConversation) return;
    const loadMessages = async () => {
      const response = await api.get(`/chat/conversations/${activeConversation}/messages`);
      setMessages(response.data);
      await api.post(`/chat/conversations/${activeConversation}/read`);
    };
    loadMessages();
    const timer = window.setInterval(loadMessages, 5000);
    return () => window.clearInterval(timer);
  }, [activeConversation]);

  const searchUsers = async (event: React.FormEvent) => {
    event.preventDefault();
    const response = await api.get('/users/search', { params: { q: query } });
    setResults(response.data);
  };

  const requestFriend = async (userId: string) => {
    await api.post('/friends/request', { userId });
    setStatus('Cererea de prietenie a fost trimisa.');
    await loadSocial();
  };

  const respond = async (requestId: string, action: 'accept' | 'reject') => {
    if (action === 'accept') await api.post(`/friends/${requestId}/accept`);
    else await api.delete(`/friends/${requestId}/reject`);
    await loadSocial();
  };

  const removeFriend = async (friendId: string) => {
    await api.delete(`/friends/${friendId}`);
    await loadSocial();
  };

  const startChat = async (userId: string) => {
    const response = await api.post('/chat/direct', { userId });
    setActiveConversation(response.data.id);
    setActiveTab('chat');
    await loadSocial();
  };

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeConversation || !messageText.trim()) return;
    await api.post(`/chat/conversations/${activeConversation}/messages`, { body: messageText });
    setMessageText('');
    const response = await api.get(`/chat/conversations/${activeConversation}/messages`);
    setMessages(response.data);
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    await loadSocial();
  };

  const tabs = [
    ['friends', 'Prieteni'],
    ['chat', 'Chat'],
    ['notifications', 'Notificari'],
  ];
  const activeChat = conversations.find((conversation) => conversation.id === activeConversation);

  return (
    <section className="space-y-6">
      <div className="steam-panel p-6">
        <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Comunitate</p>
        <h1 className="mt-2 text-3xl font-black text-white">Prieteni, chat si activitate</h1>
        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map(([id, label]) => (
            <button key={id} onClick={() => setActiveTab(id)} className={`px-4 py-2 text-sm font-black uppercase ${activeTab === id ? 'steam-button' : 'bg-[#0e1722] text-[#c7d5e0]'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'friends' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <section className="steam-panel p-6">
            <h2 className="text-xl font-black uppercase text-white">Cauta utilizatori</h2>
            <form onSubmit={searchUsers} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input value={query} onChange={(event) => setQuery(event.target.value)} className="steam-input min-w-0 flex-1 px-4 py-3" placeholder="Nickname" />
              <button className="steam-button shrink-0 px-5 py-3">Cauta</button>
            </form>
            {status && <p className="mt-3 text-sm font-bold text-[#a4d007]">{status}</p>}
            <div className="mt-5 grid gap-3">
              {results.map((result) => (
                <div key={result.id} className="flex flex-col gap-3 bg-[#0e1722] p-3 sm:flex-row sm:items-center sm:justify-between">
                  <Link to={`/users/${result.id}`} className="flex min-w-0 items-center gap-3">
                    <ProductImage src={result.avatarUrl || defaultAvatar} alt={result.nickname} className="h-12 w-12" />
                    <div className="min-w-0">
                      <div className="truncate font-bold text-white">{result.nickname}</div>
                      <div className="text-xs text-[#8f98a0]">Nivel {result.accountLevel}</div>
                    </div>
                  </Link>
                  <button onClick={() => requestFriend(result.id)} className="steam-green shrink-0 px-3 py-2 text-sm font-black">Adauga</button>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <div className="steam-panel p-6">
              <h2 className="text-xl font-black uppercase text-white">Cereri primite</h2>
              <div className="mt-4 grid gap-3">
                {pending.map((request) => (
                  <div key={request.id} className="flex flex-col gap-3 bg-[#0e1722] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductImage src={request.requester.avatarUrl || defaultAvatar} alt={request.requester.nickname} className="h-11 w-11" />
                      <span className="min-w-0 truncate font-bold text-white">{request.requester.nickname}</span>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button onClick={() => respond(request.id, 'accept')} className="steam-green px-3 py-2 text-sm font-black">Accepta</button>
                      <button onClick={() => respond(request.id, 'reject')} className="bg-[#223246] px-3 py-2 text-sm font-bold">Respinge</button>
                    </div>
                  </div>
                ))}
                {pending.length === 0 && <p className="text-[#8f98a0]">Nu ai cereri noi.</p>}
              </div>
            </div>

            <div className="steam-panel p-6">
              <h2 className="text-xl font-black uppercase text-white">Lista de prieteni</h2>
              <div className="mt-4 grid gap-3">
                {friends.map((row) => (
                  <div key={row.id} className="flex flex-col gap-3 bg-[#0e1722] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <Link to={`/users/${row.friend.id}`} className="flex min-w-0 items-center gap-3">
                      <ProductImage src={row.friend.avatarUrl || defaultAvatar} alt={row.friend.nickname} className="h-11 w-11" />
                      <span className="truncate font-bold text-white">{row.friend.nickname}</span>
                    </Link>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button onClick={() => startChat(row.friend.id)} className="steam-button px-3 py-2 text-sm">Chat</button>
                      <button onClick={() => removeFriend(row.friend.id)} className="bg-[#223246] px-3 py-2 text-sm">Elimina</button>
                    </div>
                  </div>
                ))}
                {friends.length === 0 && <p className="text-[#8f98a0]">Lista de prieteni este goala.</p>}
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <aside className="steam-panel p-5">
            <h2 className="text-lg font-black uppercase text-white">Conversatii</h2>
            <div className="mt-4 grid gap-2">
              {conversations.map((conversation) => {
                const other = conversation.participants.find((participant) => participant.userId !== user?.id)?.user;
                return (
                  <button key={conversation.id} onClick={() => setActiveConversation(conversation.id)} className={`min-w-0 p-3 text-left ${activeConversation === conversation.id ? 'bg-[#223246]' : 'bg-[#0e1722]'}`}>
                    <div className="truncate font-bold text-white">{other?.nickname || 'Conversatie'}</div>
                    <div className="mt-1 truncate text-xs text-[#8f98a0]">{conversation.messages[0]?.body || 'Fara mesaje'}</div>
                  </button>
                );
              })}
            </div>
          </aside>
          <section className="steam-panel flex min-h-[520px] flex-col p-5">
            <h2 className="text-lg font-black uppercase text-white">{activeChat ? 'Chat privat' : 'Selecteaza o conversatie'}</h2>
            <div className="mt-4 flex-1 space-y-3 overflow-auto bg-[#0e1722] p-4">
              {messages.map((message) => (
                <div key={message.id} className={`max-w-[92%] break-words p-3 sm:max-w-[80%] ${message.sender.id === user?.id ? 'ml-auto bg-[#1a9fff] text-[#06101c]' : 'bg-[#223246] text-[#c7d5e0]'}`}>
                  <div className="truncate text-xs font-bold opacity-80">{message.sender.nickname}</div>
                  <div className="whitespace-pre-wrap break-words">{message.body}</div>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input value={messageText} onChange={(event) => setMessageText(event.target.value)} disabled={!activeConversation} className="steam-input min-w-0 flex-1 px-4 py-3" placeholder="Scrie mesaj..." />
              <button disabled={!activeConversation} className="steam-button shrink-0 px-5 py-3 disabled:opacity-50">Trimite</button>
            </form>
          </section>
        </div>
      )}

      {activeTab === 'notifications' && (
        <section className="steam-panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black uppercase text-white">Notificari</h2>
            <button onClick={markAllRead} className="bg-[#223246] px-4 py-2 text-sm font-bold">Marcheaza citite</button>
          </div>
          <div className="mt-4 grid gap-3">
            {notifications.map((notification) => (
              <Link key={notification.id} to={notification.link || '/community'} className={`block p-4 ${notification.readAt ? 'bg-[#0e1722]' : 'bg-[#12324a]'}`}>
                <div className="font-black text-white">{notification.title}</div>
                <div className="mt-1 text-sm text-[#c7d5e0]">{notification.body}</div>
                <div className="mt-2 text-xs text-[#8f98a0]">{new Date(notification.createdAt).toLocaleString('ro-MD')}</div>
              </Link>
            ))}
            {notifications.length === 0 && <p className="text-[#8f98a0]">Nu ai notificari.</p>}
          </div>
        </section>
      )}
    </section>
  );
};

export default Community;
