import { Building2, CalendarDays, Mail, ShieldCheck, User as UserIcon, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-gray-900">{value || 'Not available'}</p>
      </div>
    </div>
  );
}

export default function AdminProfile() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Profile</h1>
        <p className="text-sm text-gray-600">Authenticated administrator account details.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 text-center lg:col-span-1">
          <Avatar name={user?.name || 'System Administrator'} size="xl" className="mx-auto" />
          <h2 className="mt-4 text-lg font-semibold text-gray-900">{user?.name || 'System Administrator'}</h2>
          <p className="mt-1 text-sm text-gray-500">{user?.email || '�?"'}</p>
          <div className="mt-4 flex justify-center">
            <Badge tone="success" className="capitalize">{user?.role || 'admin'}</Badge>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <DetailRow icon={Mail} label="Email" value={user?.email} />
            <DetailRow icon={UserIcon} label="Username" value={user?.username || user?.email} />
            <DetailRow icon={ShieldCheck} label="Access level" value="Administrative access (role-based)" />
            <DetailRow icon={Building2} label="Department" value="University Administration" />
            <DetailRow icon={CalendarDays} label="Account type" value="Authenticated admin account" />
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-gmu-border bg-gmu-cream/50 px-4 py-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gmu-brown" />
            <p className="text-sm text-gmu-muted">Profile editing is not enabled here. Admin account changes must go through secure backend-managed administration flows.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
