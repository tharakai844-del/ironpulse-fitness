import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(`/portal/${user.role.toLowerCase()}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Demo@2026');
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
        <h1 className="text-2xl font-black text-white">SIGN IN TO IRONPULSE</h1>
        <p className="mt-1 text-sm text-zinc-400">Access your personalized portal.</p>

        {error && <div className="mt-4 rounded-lg bg-red-500/15 p-3 text-xs text-red-400">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="text-xs font-semibold text-zinc-300">Email</label>
            <input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none" />
          </div>
          <div>
            <label htmlFor="login-password" className="text-xs font-semibold text-zinc-300">Password</label>
            <input id="login-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none" />
          </div>
          <button disabled={loading} className="w-full rounded-lg bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 border-t border-zinc-800 pt-4">
            <p className="text-xs font-semibold text-zinc-400">Dev Demo Accounts (Password: Demo@2026)</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { label: 'Admin', email: 'admin@ironpulse.fit' },
                { label: 'Receptionist', email: 'reception1@ironpulse.fit' },
                { label: 'Trainer', email: 'trainer1@ironpulse.fit' },
                { label: 'Member', email: 'member1@ironpulse.fit' },
              ].map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => fillDemo(d.email)}
                  className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-300 hover:border-red-500"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-zinc-400">
          New to IronPulse? <Link to="/register" className="font-semibold text-red-500 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', fitnessGoal: 'General Fitness' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/portal/member');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
        <h1 className="text-2xl font-black text-white">JOIN IRONPULSE</h1>
        <p className="mt-1 text-sm text-zinc-400">Create your member account.</p>

        {error && <div className="mt-4 rounded-lg bg-red-500/15 p-3 text-xs text-red-400">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="First Name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <input required placeholder="Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
          </div>
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
          <input required type="password" minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
          <button disabled={loading} className="w-full rounded-lg bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700">
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <p className="mt-5 text-center text-xs text-zinc-400">
          Already a member? <Link to="/login" className="font-semibold text-red-500 hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
