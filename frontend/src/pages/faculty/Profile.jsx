import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapFaculty } from '../../api/adapters';
import { User, Mail, Phone, MapPin, Calendar, Building, GraduationCap } from 'lucide-react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const stripLocal = (row) => {
  if (!row) return row;
  const { __local, __localAction, ...rest } = row;
  return rest;
};

export default function FacultyProfile() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const {
    data: facultyList,
    setData: setFacultyList,
    error,
    loading,
    retry,
    source,
    isEmpty,
  } = useApiData('/api/faculty', [], mapFaculty);
  const faculty = useMemo(() => facultyList.find((item) =>
    String(item.id) === String(user?.id) || item.email === user?.email || item.employeeId === user?.employeeId
  ) || facultyList[0] || {}, [facultyList, user]);
  const [editing, setEditing] = useState(false);
  const [profileLocal, setProfileLocal] = useState(false);
  const [profile, setProfile] = useState({
    name: faculty.name || '—',
    email: faculty.email || '—',
    phone: faculty.phone || '—',
    address: faculty.address || '',
  });
  const [formData, setFormData] = useState({
    name: faculty.name || '—',
    email: faculty.email || '—',
    phone: faculty.phone || '—',
    address: faculty.address || '',
  });

  useEffect(() => {
    const next = {
      name: faculty.name || '—',
      email: faculty.email || '—',
      phone: faculty.phone || '—',
      address: faculty.address || '',
    };
    setProfile(next);
    setFormData(next);
  }, [faculty]);

  const handleSave = async () => {
    const nextProfile = { ...formData };
    const sourceFaculty = stripLocal(faculty);
    const facultyId = Number(sourceFaculty?.id);
    const nameParts = String(nextProfile.name || '').trim().split(/\s+/);
    const firstName = nameParts.shift() || 'Faculty';
    const lastName = nameParts.join(' ') || 'Member';
    try {
      if (!Number.isFinite(facultyId)) throw new Error('Offline profile data');
      const saved = await api.put(`/api/faculty/${facultyId}`, {
        employeeId: sourceFaculty.employeeId || 'EMP-0000',
        firstName,
        lastName,
        email: nextProfile.email,
        phone: nextProfile.phone,
        departmentId: Number(sourceFaculty.departmentId) || 1,
        designation: sourceFaculty.designation || '',
        joinDate: sourceFaculty.joinDate,
      });
      setFacultyList((prev) => prev.map((item) => (
        String(item.id) === String(sourceFaculty.id)
          ? mapFaculty({ ...stripLocal(item), ...saved, firstName, lastName, name: `${firstName} ${lastName}`, address: nextProfile.address })
          : item
      )));
      setProfile(nextProfile);
      setProfileLocal(false);
      setEditing(false);
      addToast({ type: 'success', message: 'Profile changes saved successfully.' });
    } catch {
      setFacultyList((prev) => prev.map((item) => (
        String(item.id) === String(sourceFaculty.id)
          ? { ...stripLocal(item), ...nextProfile, __local: true }
          : item
      )));
      setProfile(nextProfile);
      setProfileLocal(true);
      setEditing(false);
      addToast({ type: 'error', message: error?.message || 'Unable to save profile changes.' });
    }
  };


  const handleCancel = () => {
    setFormData({ ...profile });
    setEditing(false);
  };

  const showLocal = profileLocal || Boolean(faculty.__local);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
          <p className="text-gray-500">Manage your personal information</p>
        </div>
        <div className="flex items-center gap-3">
          <DataSourceBadge source={source} />
          <Button onClick={() => (editing ? handleCancel() : setEditing(true))}>
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
        </div>
      </div>
      {error && <ApiErrorState error={error} onRetry={retry} label="Unable to load your profile." />}
      {loading && <ApiLoadingState label="Loading profile..." />}
      {isEmpty && !loading && !error && <ApiEmptyState label="No profile data available." />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <Card.Body className="p-6 text-center">
              <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4 border border-gray-200">
                <img src={faculty.avatar} alt={profile.name} className="w-full h-full object-cover rounded-full" />
              </div>
              <h3 className="font-bold text-gray-900">
                <span className="flex items-center justify-center gap-2">{profile.name}{showLocal && <LocalBadge />}</span>
              </h3>
              <p className="text-gray-500 text-sm">{faculty.employeeId || '—'}</p>
              <Badge variant="success" className="mt-3 text-xs">{faculty.designation || 'Unavailable'}</Badge>
            </Card.Body>
          </Card>

          <Card className="mt-4">
            <Card.Body className="p-4">
              <h3 className="font-semibold text-gray-900 mb-4">Faculty Info</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Building className="w-4 h-4 text-gray-400 shrink-0" />
                  <span className="text-sm text-gray-600">Department:</span>
                  <span className="ml-auto text-sm font-medium text-gray-800">{faculty.department || 'Unavailable'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <GraduationCap className="w-4 h-4 text-gray-400 shrink-0" />
                  <span className="text-sm text-gray-600">Designation:</span>
                  <span className="ml-auto text-sm font-medium text-gray-800">{faculty.designation || 'Unavailable'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                  <span className="text-sm text-gray-600">Join Date:</span>
                  <span className="ml-auto text-sm font-medium text-gray-800">{faculty.joinDate || '—'}</span>
                </div>
              </div>
            </Card.Body>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <Card.Body className="p-6">
              <h3 className="font-semibold text-gray-900 mb-6">Contact Information</h3>
              <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    value={formData.name}
                    disabled={!editing}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  <Input
                    label="Email"
                    value={formData.email}
                    type="email"
                    disabled={!editing}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <Input
                  label="Phone Number"
                  value={formData.phone}
                  type="tel"
                  disabled={!editing}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
                <Input
                  label="Address"
                  value={formData.address}
                  disabled={!editing}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </form>

              {editing && (
                <div className="mt-6 flex gap-3">
                  <Button variant="outline" onClick={handleCancel}>
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={handleSave}>
                    Save Changes
                  </Button>
                </div>
              )}

              {!editing && (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <User className="w-4 h-4" />
                    <span className="break-words">{profile.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span className="break-all">{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span className="break-words">{profile.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span className="break-words">{profile.address}</span>
                  </div>
                </div>
              )}

              <p className="mt-4 text-xs text-gray-400 italic">
                Note: Unsaved changes are kept locally until the server is available.
              </p>
            </Card.Body>
          </Card>
        </div>
      </div>
    </div>
  );
}
