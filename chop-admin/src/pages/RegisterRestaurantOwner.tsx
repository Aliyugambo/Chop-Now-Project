import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, LockKeyhole, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { registerRestaurantOwner } from '../api/auth';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function RegisterRestaurantOwner() {
  const { login } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordTooShort = password.length > 0 && password.length < 8;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;
  const isFormValid =
    firstName.trim().length > 0
    && lastName.trim().length > 0
    && email.trim().length > 0
    && phone.trim().length > 0
    && password.length >= 8
    && password === confirmPassword;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await registerRestaurantOwner({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      await login(email.trim(), password);
    } catch (registrationError) {
      setError(getApiErrorMessage(registrationError, 'Restaurant owner registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="card">
          <div className="flex items-center gap-2 mb-6">
            <div className="rounded-lg bg-brand-600 p-2">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Restaurant owner registration
            </h2>
          </div>
          <p className="text-sm text-neutral-600 mb-6">
            Create your restaurant-owner account, then add your restaurant for admin approval.
          </p>

          {error ? (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 mb-4">{error}</div>
          ) : null}

          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                icon={<User className="h-4 w-4" />}
                label="First name"
                value={firstName}
                onChange={setFirstName}
              />
              <Field
                icon={<User className="h-4 w-4" />}
                label="Last name"
                value={lastName}
                onChange={setLastName}
              />
            </div>
            <Field
              icon={<Mail className="h-4 w-4" />}
              label="Email address"
              value={email}
              onChange={setEmail}
              type="email"
            />
            <Field
              icon={<Phone className="h-4 w-4" />}
              label="Phone number"
              value={phone}
              onChange={setPhone}
            />
            <Field
              icon={<LockKeyhole className="h-4 w-4" />}
              label="Password"
              value={password}
              onChange={setPassword}
              type="password"
            />
            {passwordTooShort ? (
              <p className="text-sm text-amber-700">
                Password must contain at least 8 characters.
              </p>
            ) : null}
            <Field
              icon={<LockKeyhole className="h-4 w-4" />}
              label="Confirm password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              type="password"
            />
            {passwordsMismatch ? (
              <p className="text-sm text-red-600">
                Passwords do not match.
              </p>
            ) : null}
            <button
              type="submit"
              disabled={loading || !isFormValid}
              className="btn-primary w-full"
            >
              {loading ? 'Creating account...' : 'Create restaurant-owner account'}
            </button>
          </form>

          <p className="text-sm text-neutral-500 text-center mt-6">
            Already registered?{' '}
            <Link to="/login" className="text-brand-600 hover:text-brand-700 font-medium">
              Sign in
            </Link>
          </p>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-neutral-500">
            <ShieldCheck className="h-4 w-4" />
            Restaurant-owner accounts are managed on the admin web platform.
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  icon,
  label,
  value,
  onChange,
  type = 'text',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="label">{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-3 text-neutral-400">{icon}</span>
        <input
          className="input pl-10"
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          minLength={type === 'password' ? 8 : undefined}
        />
      </div>
    </div>
  );
}
