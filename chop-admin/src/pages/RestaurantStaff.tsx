import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { assignStaff, listStaff, removeStaff } from '../api/restaurants';
import { getApiErrorMessage } from '../api/client';
import { ArrowLeft, User } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const STAFF_ROLES = [
  { value: 'RESTAURANT_MANAGER', label: 'Restaurant Manager' },
  { value: 'RESTAURANT_STAFF', label: 'Restaurant Staff' },
];

export default function RestaurantStaff() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [newUserId, setNewUserId] = useState('');
  const [newRole, setNewRole] = useState('RESTAURANT_MANAGER');

  useEffect(() => {
    if (!id) return;
    let active = true;
    void listStaff(id)
      .then((data: any) => { if (active) setStaff(data); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load staff.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const assign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await assignStaff(id!, { userId: newUserId, role: newRole });
      setNewUserId('');
      setNewRole('RESTAURANT_MANAGER');
      setNotice('Staff assigned successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      // Refresh staff list
      const data = await listStaff(id!);
      setStaff(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to assign staff.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (staffId: string) => {
    if (!window.confirm('Remove this staff member from the restaurant?')) return;
    setRemoving(staffId);
    setError(null);
    try {
      await removeStaff(staffId);
      setNotice('Staff removed successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const data = await listStaff(id!);
      setStaff(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to remove staff.'));
    } finally {
      setRemoving(null);
    }
  };

  if (loading) return <div className="card p-6">Loading staff...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="small" onClick={() => navigate('/vendor/restaurants')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
        </div>
        <h2 className="text-lg font-semibold text-neutral-900">Restaurant Staff</h2>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      <Card title="Assign New Staff Member">
        <form onSubmit={assign} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <label className="label">User email or ID</label>
            <input
              className="input"
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
              placeholder="Enter user email or ID"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="label">Role</label>
            <select
              className="input"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            >
              {STAFF_ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <p className="text-xs text-neutral-500">Managers can manage menus and staff. Staff has limited access.</p>
          </div>
          <Button type="submit" disabled={saving || !newUserId} variant="primary">
            {saving ? 'Assigning...' : 'Assign Staff'}
          </Button>
        </form>
      </Card>

      <Card title="Current Staff">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Name</th>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Email</th>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Role</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-neutral-500">
                    No staff assigned yet. Add a manager or staff member above.
                  </td>
                </tr>
              ) : (
                staff.map((s) => (
                  <tr key={s.id} className="border-b border-neutral-100">
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-neutral-400" />
                        <span className="font-medium text-neutral-900">
                          {s.user?.firstName} {s.user?.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 text-sm text-neutral-600">{s.user?.email}</td>
                    <td className="py-4">
                      <span className={`badge ${s.role === 'RESTAURANT_MANAGER' ? 'border-blue-100 bg-blue-50 text-blue-700' : 'border-neutral-100 bg-neutral-50 text-neutral-700'}`}>
                        {s.role}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <Button
                        size="small"
                        variant="danger"
                        disabled={removing === s.id}
                        onClick={() => remove(s.id)}
                      >
                        {removing === s.id ? '...' : 'Remove'}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
