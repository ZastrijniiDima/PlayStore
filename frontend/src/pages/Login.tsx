import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
      navigate('/profile');
    } catch {
      setError('Email sau parolă incorectă.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_420px]">
      <div className="steam-panel min-h-[520px] p-8 lg:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">PlayStore</p>
        <h1 className="mt-4 text-4xl font-black text-white lg:text-5xl">Intră în contul tău de jucător.</h1>
        <p className="mt-5 max-w-xl leading-7 text-[#8f98a0]">
          Accesează biblioteca, lista de favorite, istoricul cumpărăturilor și profilul tău în stil Steam.
        </p>
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          {['Bibliotecă permanentă', 'Wishlist salvat', 'Profil public'].map((item) => (
            <div key={item} className="bg-[#0e1722] p-4 font-bold text-[#c7d5e0]">{item}</div>
          ))}
        </div>
      </div>

      <div className="steam-panel p-7">
        <h2 className="text-2xl font-black text-white">Autentificare</h2>
        <p className="mt-2 text-sm text-[#8f98a0]">Folosește email-ul și parola contului.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Email</label>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" required />
          </div>
          <div>
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Parolă</label>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" required />
          </div>

          {error && <p className="bg-red-950/50 px-4 py-3 text-sm text-red-200">{error}</p>}

          <button type="submit" disabled={loading} className="steam-button w-full px-5 py-3 disabled:opacity-60">
            {loading ? 'Se autentifică...' : 'Autentificare'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-[#8f98a0]">
          Nu ai cont? <Link to="/register" className="font-bold text-[#66c0f4] hover:text-white">Înregistrare</Link>
        </div>
      </div>
    </section>
  );
};

export default Login;
