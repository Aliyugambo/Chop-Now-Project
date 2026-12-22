import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in. Check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-md">
        <div className="card mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <div className="rounded-lg bg-brand-600 p-2">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-900 tracking-tight">Chop<span className="text-brand-600">Admin</span></h2>
          </div>
          <p className="text-sm text-neutral-600 mb-6">Sign in to the admin or restaurant-owner platform</p>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 mb-4">{error}</div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                <input
                  type="email"
                  className="input pl-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@chopnow.com"
                />
              </div>
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                <input
                  type="password"
                  className="input pl-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || !email || !password}
              className="btn-primary w-full"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          <p className="text-sm text-neutral-500 text-center mt-6">
            Restaurant owner?{' '}
            <Link to="/register-owner" className="text-brand-600 hover:text-brand-700 font-medium">
              Create an account
            </Link>
            {' · '}
            <Link to="/" className="text-brand-600 hover:text-brand-700 font-medium">
              Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
