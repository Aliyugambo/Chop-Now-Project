import { useEffect, useState } from 'react';
import {
  createUser,
  deleteAdminUser,
  getPendingRiders,
  getUsers,
  verifyRider,
  type PendingRider,
} from '../api/admin';
import { getApiErrorMessage } from '../api/client';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Mail, LockKeyhole, Users } from 'lucide-react';
import type { User } from '../types';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'RESTAURANT_OWNER', label: 'Restaurant Owner' },
  { value: 'RESTAURANT_MANAGER', label: 'Restaurant Manager' },
  { value: 'RIDER', label: 'Rider' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
];

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [pendingRiders, setPendingRiders] = useState<PendingRider[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('RESTAURANT_OWNER');

  const fetchUsers = async () => {
    setUsersLoading(true);
    setError(null);
    try {
      const data = await getUsers();
      const raw = data as unknown;
      const usersArray = Array.isArray(raw)
        ? raw
        : raw && typeof raw === 'object' && 'users' in raw
          ? raw.users
          : [];
      setUsers(usersArray as User[]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users.'));
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchPendingRiders = async () => {
    try {
      setPendingRiders(await getPendingRiders());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load pending riders.'));
    }
  };

  useEffect(() => {
    void fetchUsers();
    void fetchPendingRiders();
  }, []);

  const approveRider = async (riderId: string) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await verifyRider(riderId);
      setNotice('Rider approved successfully.');
      await fetchPendingRiders();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to approve rider.'));
    } finally {
      setLoading(false);
    }
  };

  const removeUser = async (user: User) => {
    if (!window.confirm(`Delete ${user.firstName} ${user.lastName}? This account will no longer be able to sign in.`)) {
      return;
    }
    setDeletingId(user.id);
    setError(null);
    setNotice(null);
    try {
      await deleteAdminUser(user.id);
      setNotice('User deleted successfully.');
      await fetchUsers();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete user.'));
    } finally {
      setDeletingId(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await createUser({ firstName, lastName, email, phone: phone || undefined, password, role });
      setNotice('User created successfully.');
      setFirstName(''); setLastName(''); setEmail(''); setPhone(''); setPassword(''); setRole('RESTAURANT_OWNER');
      void fetchUsers();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create user.'));
    } finally {
      setLoading(false);
    }
  };

  const roleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'border-blue-100 bg-blue-50 text-blue-700';
      case 'SUPER_ADMIN': return 'border-purple-100 bg-purple-50 text-purple-700';
      case 'RESTAURANT_OWNER': return 'border-amber-100 bg-amber-50 text-amber-700';
      case 'RESTAURANT_MANAGER': return 'border-amber-100 bg-amber-50 text-amber-700';
      case 'CUSTOMER': return 'border-green-100 bg-green-50 text-green-700';
      case 'RIDER': return 'border-indigo-100 bg-indigo-50 text-indigo-700';
      default: return 'border-neutral-100 bg-neutral-50 text-neutral-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          <h2 className="text-lg font-semibold text-neutral-900">All Users</h2>
        </div>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      <Card title="Pending Rider Verification">
        {pendingRiders.length === 0 ? (
          <div className="p-6 text-sm text-neutral-500">No rider registrations are waiting for approval.</div>
        ) : (
          <div className="space-y-3 p-4">
            {pendingRiders.map((rider) => (
              <div key={rider.id} className="flex flex-col gap-3 rounded-lg border border-neutral-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-neutral-900">
                    {rider.user.firstName} {rider.user.lastName}
                  </p>
                  <p className="text-sm text-neutral-500">{rider.user.email} · {rider.user.phone || 'No phone'}</p>
                  <p className="text-sm text-neutral-600">
                    {rider.vehicleType || 'Vehicle'} · {rider.vehiclePlate || 'No plate'}
                  </p>
                  {rider.documents?.licenseUrl ? (
                    <a className="text-sm text-blue-600" href={rider.documents.licenseUrl} target="_blank" rel="noreferrer">
                      View driver license
                    </a>
                  ) : null}
                  {rider.documents?.vehicleRegistrationUrl ? (
                    <a className="ml-3 text-sm text-blue-600" href={rider.documents.vehicleRegistrationUrl} target="_blank" rel="noreferrer">
                      View vehicle registration
                    </a>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="primary"
                  disabled={loading}
                  onClick={() => void approveRider(rider.id)}
                >
                  {loading ? 'Approving...' : 'Approve rider'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Create New Account">
        <form onSubmit={submit} className="space-y-4 max-w-md">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="label">First name</label>
              <input className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John" required />
            </div>
            <div className="space-y-2">
              <label className="label">Last name</label>
              <input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" required />
            </div>
          </div>
          <div className="space-y-2">
            <label className="label">Email address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
              <input className="input pl-10" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" required />
            </div>
          </div>
          <div className="space-y-2">
            <label className="label">Phone number</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+2348012345678" />
          </div>
          <div className="space-y-2">
            <label className="label">Password</label>
            <div className="relative">
              <LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
              <input className="input pl-10" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={8} />
            </div>
            <p className="text-xs text-neutral-500">Minimum 8 characters.</p>
          </div>
          <div className="space-y-2">
            <label className="label">Role</label>
            <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {notice && <p className="text-sm text-green-600">{notice}</p>}
          <Button type="submit" disabled={loading} variant="primary">
            {loading ? 'Creating...' : 'Create user'}
          </Button>
        </form>
      </Card>

      <Card title="All Users">
        {usersLoading ? (
          <div className="p-6 flex items-center justify-center">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Name</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Email</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Phone</th>
                  <th className="text-center text-xs font-semibold text-neutral-500 uppercase pb-3">Role</th>
                  <th className="text-center text-xs font-semibold text-neutral-500 uppercase pb-3">Status</th>
                  <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Joined</th>
                  <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-neutral-500">No users found.</td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="border-b border-neutral-100">
                      <td className="py-4 font-medium text-neutral-900">
                        {user.firstName} {user.lastName}
                      </td>
                      <td className="py-4 text-sm text-neutral-600">{user.email}</td>
                      <td className="py-4 text-sm text-neutral-600">{user.phone || '—'}</td>
                      <td className="py-4 text-center">
                        <span className={`badge ${roleBadge(user.role)} text-[10px]`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-4 text-center">
                        <span className={`badge ${user.status === 'ACTIVE' ? 'border-green-100 bg-green-50 text-green-700' : 'border-neutral-100 bg-neutral-50 text-neutral-700'}`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="py-4 text-right text-sm text-neutral-500">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 text-right">
                        <Button
                          size="small"
                          variant="danger"
                          disabled={deletingId === user.id || currentUser?.id === user.id}
                          onClick={() => void removeUser(user)}
                          title={currentUser?.id === user.id ? 'You cannot delete your own account' : undefined}
                        >
                          {deletingId === user.id ? 'Deleting...' : 'Delete'}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Notes">
        <p className="text-sm text-neutral-600">
          Admin accounts can be created here. Customer accounts are created through the mobile app sign-up.
        </p>
      </Card>
    </div>
  );
}
