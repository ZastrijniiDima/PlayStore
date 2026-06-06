import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

type SupportMessage = {
  id: string;
  body: string;
  fromAdmin: boolean;
  createdAt: string;
};

type SupportTicket = {
  id: string;
  status: string;
  messages: SupportMessage[];
};

const Support = () => {
  const { user } = useAuth();
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const loadTicket = async () => {
    if (!user) return;
    const response = await api.get('/support/me');
    setTicket(response.data);
  };

  useEffect(() => {
    loadTicket();
    const timer = window.setInterval(loadTicket, 6000);
    return () => window.clearInterval(timer);
  }, [user]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      setError('Autentifica-te pentru a deschide chatul de suport.');
      return;
    }
    await api.post('/support/messages', { body });
    setBody('');
    await loadTicket();
  };

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="steam-panel p-6">
        <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Suport</p>
        <h1 className="mt-3 text-4xl font-black text-white">Chat suport PlayStore</h1>
        <p className="mt-4 leading-7 text-[#8f98a0]">
          Mesajele trimise aici ajung in Telegram la administratori si moderatori. Raspunsurile apar inapoi in acest chat.
        </p>
        {ticket && <div className="mt-4 text-sm text-[#8f98a0]">Ticket #{ticket.id.slice(0, 8)} · {ticket.status}</div>}
      </div>

      <div className="steam-panel flex min-h-[560px] flex-col p-5">
        <div className="flex-1 space-y-3 overflow-auto bg-[#0e1722] p-4">
          {(ticket?.messages || []).map((message) => (
            <div key={message.id} className={`max-w-[92%] break-words p-3 sm:max-w-[82%] ${message.fromAdmin ? 'bg-[#223246]' : 'ml-auto bg-[#1a9fff] text-[#06101c]'}`}>
              <div className="truncate text-xs font-bold opacity-80">{message.fromAdmin ? 'PlayStore Support' : user?.nickname}</div>
              <div className="whitespace-pre-wrap break-words">{message.body}</div>
              <div className="mt-2 text-[11px] opacity-70">{new Date(message.createdAt).toLocaleString('ro-MD')}</div>
            </div>
          ))}
          {(!ticket || ticket.messages.length === 0) && <p className="text-[#8f98a0]">Trimite primul mesaj pentru a deschide ticket-ul.</p>}
        </div>
        <form onSubmit={send} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input value={body} onChange={(event) => setBody(event.target.value)} className="steam-input min-w-0 flex-1 px-4 py-3" placeholder="Descrie problema..." />
          <button className="steam-button shrink-0 px-5 py-3">Trimite</button>
        </form>
        {error && <p className="mt-3 text-sm font-bold text-red-300">{error}</p>}
      </div>
    </section>
  );
};

export default Support;
