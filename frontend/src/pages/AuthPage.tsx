import { useState, type FormEvent } from 'react';
import { errorMessage } from '../api';
import { useAuth } from '../auth';
import { ErrorBanner, inputClass, primaryBtn } from '../components/ui';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-8 shadow-2xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">🎟️ TicketHub</h1>
          <p className="text-sm text-slate-500">{mode === 'login' ? 'Welcome back' : 'Create your account'}</p>
        </div>
        {mode === 'register' && (
          <input className={inputClass} placeholder="Full name" aria-label="Name" value={form.name} onChange={set('name')} required />
        )}
        <input className={inputClass} type="email" placeholder="Email" aria-label="Email" value={form.email} onChange={set('email')} required />
        <input className={inputClass} type="password" placeholder="Password (min 8 characters)" aria-label="Password" value={form.password} onChange={set('password')} required />
        <ErrorBanner>{error}</ErrorBanner>
        <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="w-full text-sm text-indigo-600 hover:underline">
          {mode === 'login' ? 'New here? Create an account' : 'Already registered? Log in'}
        </button>
      </form>
    </main>
  );
}