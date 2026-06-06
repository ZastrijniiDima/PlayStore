import { useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import api from '../lib/api';
import { formatCurrency } from '../lib/format';
import type { Wallet as WalletType } from '../lib/types';

const Wallet = () => {
  const [wallet, setWallet] = useState<WalletType | null>(null);
  const [amount, setAmount] = useState('100');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const loadWallet = async () => {
    const response = await api.get('/wallet');
    setWallet(response.data);
  };

  useEffect(() => {
    loadWallet().finally(() => setLoading(false));
  }, []);

  const topUp = async (event: React.FormEvent) => {
    event.preventDefault();
    await api.post('/wallet/top-up', { amount: Number(amount) });
    setMessage('Sold alimentat.');
    await loadWallet();
  };

  const redeem = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await api.post('/wallet/redeem', { code });
      setCode('');
      setMessage('Cod aplicat in portofel.');
      await loadWallet();
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string | string[] }>;
      const responseMessage = axiosError.response?.data?.message;
      setMessage(Array.isArray(responseMessage) ? responseMessage.join(' ') : responseMessage || 'Codul nu poate fi folosit.');
    }
  };

  if (loading) return <div className="steam-panel p-8 text-[#8f98a0]">Se incarca portofelul...</div>;

  return (
    <section className="space-y-6">
      <div className="steam-panel p-6">
        <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Portofel</p>
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl font-black text-white">{formatCurrency(wallet?.balance || 0)}</h1>
            <p className="mt-2 text-[#8f98a0]">Sold curent disponibil pentru operatiuni PlayStore.</p>
          </div>
          {message && <div className="bg-[#0e1722] px-4 py-3 text-sm font-bold text-[#a4d007]">{message}</div>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={topUp} className="steam-panel p-6">
          <h2 className="text-xl font-black uppercase text-white">Alimentare sold</h2>
          <div className="mt-4 flex gap-2">
            <input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className="steam-input min-w-0 flex-1 px-4 py-3" />
            <button className="steam-green px-5 py-3 font-black">Alimenteaza</button>
          </div>
        </form>

        <form onSubmit={redeem} className="steam-panel p-6">
          <h2 className="text-xl font-black uppercase text-white">Cod pentru sold</h2>
          <div className="mt-4 flex gap-2">
            <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} className="steam-input min-w-0 flex-1 px-4 py-3" placeholder="TEST1000" />
            <button className="steam-button px-5 py-3">Aplica</button>
          </div>
        </form>
      </div>

      <section className="steam-panel p-6">
        <h2 className="text-xl font-black uppercase text-white">Istoric tranzactii</h2>
        <div className="mt-4 grid gap-3">
          {(wallet?.transactions || []).map((transaction) => (
            <div key={transaction.id} className="grid gap-2 bg-[#0e1722] p-4 md:grid-cols-[1fr_auto_auto] md:items-center">
              <div>
                <div className="font-bold text-white">{transaction.description}</div>
                <div className="text-xs text-[#8f98a0]">{new Date(transaction.createdAt).toLocaleString('ro-MD')} · {transaction.type}</div>
              </div>
              <div className={transaction.amount >= 0 ? 'font-black text-[#a4d007]' : 'font-black text-red-300'}>
                {transaction.amount >= 0 ? '+' : ''}{formatCurrency(transaction.amount)}
              </div>
              <div className="text-sm text-[#8f98a0]">Sold: {formatCurrency(transaction.balanceAfter)}</div>
            </div>
          ))}
          {(!wallet?.transactions || wallet.transactions.length === 0) && <p className="text-[#8f98a0]">Nu exista operatiuni in jurnal.</p>}
        </div>
      </section>
    </section>
  );
};

export default Wallet;
