import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

type NicknameCheck = {
  available: boolean;
  reason: string | null;
  similar: string[];
};

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nicknameCheck, setNicknameCheck] = useState<NicknameCheck | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(async () => {
      if (nickname.trim().length < 3) {
        setNicknameCheck(null);
        return;
      }

      try {
        const response = await api.get('/users/check-nickname', { params: { nickname } });
        setNicknameCheck(response.data);
      } catch {
        setNicknameCheck({ available: false, reason: 'Verificarea nickname-ului a eșuat.', similar: [] });
      }
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [nickname]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }

    if (!nicknameCheck?.available) {
      setError(nicknameCheck?.reason || 'Alege un nickname valid.');
      return;
    }

    setLoading(true);
    try {
      await register(nickname, email, password);
      navigate('/profile');
    } catch (submitError: any) {
      setError(submitError?.response?.data?.message || 'Contul nu a putut fi creat.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="steam-panel p-8 lg:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Cont nou</p>
        <h1 className="mt-4 text-4xl font-black text-white lg:text-5xl">Alege o identitate unică.</h1>
        <p className="mt-5 leading-7 text-[#8f98a0]">
          Nickname-urile aproape identice sunt blocate. Exemple precum Alex, Alex1 și Alex_ sunt tratate ca aceeași identitate.
        </p>
        <div className="mt-8 bg-[#0e1722] p-5 text-sm text-[#c7d5e0]">
          <div className="font-bold text-white">Reguli nickname</div>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[#8f98a0]">
            <li>minimum 3 caractere relevante</li>
            <li>litere, cifre, punct, underscore sau cratimă</li>
            <li>fără variante aproape identice cu alți utilizatori</li>
          </ul>
        </div>
      </div>

      <div className="steam-panel p-7">
        <h2 className="text-2xl font-black text-white">Înregistrare</h2>
        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Nickname</label>
            <input value={nickname} onChange={(event) => setNickname(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" required />
            {nicknameCheck && (
              <div className={`mt-2 text-sm font-semibold ${nicknameCheck.available ? 'text-[#a4d007]' : 'text-red-300'}`}>
                {nicknameCheck.available ? 'Nickname disponibil.' : nicknameCheck.reason}
                {nicknameCheck.similar.length > 0 && <span> Similar: {nicknameCheck.similar.join(', ')}</span>}
              </div>
            )}
          </div>
          <div>
            <label className="text-sm font-bold uppercase text-[#8f98a0]">Email</label>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" required />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-sm font-bold uppercase text-[#8f98a0]">Parolă</label>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" required />
            </div>
            <div>
              <label className="text-sm font-bold uppercase text-[#8f98a0]">Confirmare parolă</label>
              <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="steam-input mt-2 w-full px-4 py-3" required />
            </div>
          </div>

          {error && <p className="bg-red-950/50 px-4 py-3 text-sm text-red-200">{error}</p>}

          <button type="submit" disabled={loading || !nicknameCheck?.available} className="steam-button w-full px-5 py-3 disabled:opacity-50">
            {loading ? 'Se creează contul...' : 'Creează cont'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-[#8f98a0]">
          Ai deja cont? <Link to="/login" className="font-bold text-[#66c0f4] hover:text-white">Autentificare</Link>
        </div>
      </div>
    </section>
  );
};

export default Register;
