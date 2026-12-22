import { Building2, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export default function VendorProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Restaurant-owner profile</h1>
        <p className="text-sm text-neutral-500">
          Your account details and restaurant management options.
        </p>
      </div>

      <Card>
        <div className="p-5 space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600">
              <User className="h-7 w-7" />
            </div>
            <div>
              <p className="text-lg font-semibold text-neutral-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-sm text-neutral-500">{user.role}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ProfileField icon={<Mail className="h-4 w-4" />} label="Email" value={user.email} />
            <ProfileField icon={<Phone className="h-4 w-4" />} label="Phone" value={user.phone || 'Not provided'} />
            <ProfileField icon={<ShieldCheck className="h-4 w-4" />} label="Account status" value={user.status} />
            <ProfileField icon={<Building2 className="h-4 w-4" />} label="Platform" value="Restaurant management" />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => navigate('/vendor/restaurants')}>
              Manage restaurants
            </Button>
            <Button variant="secondary" onClick={() => navigate('/vendor/create-restaurant')}>
              Create restaurant
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function ProfileField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 p-3">
      <div className="flex items-center gap-2 text-neutral-500">
        {icon}
        <span className="text-xs font-medium uppercase">{label}</span>
      </div>
      <p className="mt-2 text-sm font-medium text-neutral-900">{value}</p>
    </div>
  );
}
