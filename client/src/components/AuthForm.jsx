import { useState } from 'react';
import { api, session } from '../api';
import { Field } from './formFields';

const input =
  'w-full rounded-md border border-paper/70 bg-night px-3 py-2 text-sm text-paper focus:border-brand focus:outline-none';

export default function AuthForm({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isLogin = mode === 'login';
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = isLogin ? { email: form.email, password: form.password } : form;
      const { token, user } = await api.post(`/auth/${isLogin ? 'login' : 'register'}`, body);
      session.set(token);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-paper bg-night p-6 text-paper">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-brand">WeektoLife</h1>
          <p className="text-sm text-mist">Organiza tu semana y planifica sin límites</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[['login', 'Entrar'], ['register', 'Crear cuenta']].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => switchMode(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                mode === k ? 'bg-brand text-night' : 'border border-paper/70 text-paper hover:bg-steel'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          {!isLogin && (
            <Field label="Nombre">
              <input className={input} value={form.name} onChange={set('name')} maxLength={60} />
            </Field>
          )}
          <Field label="Correo">
            <input type="email" required className={input} value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Contraseña">
            <input
              type="password"
              required
              className={input}
              value={form.password}
              onChange={set('password')}
            />
            {!isLogin && <span className="text-xs text-mist">Mínimo 8 caracteres.</span>}
          </Field>

          {error && <p className="text-sm text-brand">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-md bg-brand px-4 py-2 text-sm font-semibold text-night disabled:opacity-50"
          >
            {saving ? 'Un momento…' : isLogin ? 'Entrar' : 'Crear cuenta'}
          </button>
        </form>
      </div>
    </div>
  );
}
