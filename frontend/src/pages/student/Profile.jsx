import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapStudent } from '../../api/adapters';
import { User, Mail, Phone, MapPin, Calendar, GraduationCap } from 'lucide-react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

export default function StudentProfile() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const {
    data: students,
    setData: setStudents,
    error,
    loading,
    retry,
    source,
  } = useApiData('/api/students', [], mapStudent);
  const initialStudent = useMemo(() => students.find((item) =>
    String(item.id) === String(user?.id) || item.usn === user?.usn || item.email === user?.email
  ) || students[0], [students, user]);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: initialStudent?.name || '',
    email: initialStudent?.email || '',
    phone: initialStudent?.phone || '',
    address: initialStudent?.address || '',
  });
  const [formData, setFormData] = useState({
    name: initialStudent?.name || '',
    email: initialStudent?.email || '',
    phone: initialStudent?.phone || '',
    address: initialStudent?.address || '',
  });

  useEffect(() => {
    if (!initialStudent) return;
    const next = {
      name: initialStudent.name,
      email: initialStudent.email,
      phone: initialStudent.phone,
      address: initialStudent.address,
    };
    setProfile(next);
    setFormData(next);
  }, [initialStudent]);

  const handleSave = async () => {
    const currentStudent = { ...initialStudent };
    delete currentStudent.__local;
    delete currentStudent.__localAction;
    const nextProfile = { ...formData };
    const studentId = Number(currentStudent.id);
    const nameParts = String(nextProfile.name || '').trim().split(/\s+/);
    const firstName = nameParts.shift() || 'Student';
    const lastName = nameParts.join(' ') || 'Student';
    try {
      if (!Number.isFinite(studentId)) throw new Error('Offline profile data');
      const saved = await api.put(`/api/students/${studentId}`, {
        usn: currentStudent.usn || 'UNKNOWN',
        firstName,
        lastName,
        email: nextProfile.email,
        phone: nextProfile.phone,
        departmentId: Number(currentStudent.departmentId) || 1,
        semester: Number(currentStudent.semester) || 1,
        enrollmentDate: currentStudent.enrollmentDate,
        status: 'ACTIVE',
      });
      setStudents((prev) => prev.map((item) => {
        if (String(item.id) !== String(currentStudent.id)) return item;
        const clean = { ...item };
        delete clean.__local;
        delete clean.__localAction;
        return mapStudent({ ...clean, ...saved, firstName, lastName, name: `${firstName} ${lastName}`, address: nextProfile.address });
      }));
      setProfile(nextProfile);
      setEditing(false);
      addToast({ type: 'success', message: 'Profile updated successfully.' });
    } catch {
      setProfile(nextProfile);
      setEditing(false);
      setStudents((prev) => {
        const id = currentStudent.id ?? user?.id;
        const index = prev.findIndex((item) => String(item.id) === String(id));
        const localRow = {
          ...(index >= 0 ? prev[index] : {}),
          id: id ?? 'local',
          usn: currentStudent.usn || user?.usn || '—',
          name: nextProfile.name,
          email: nextProfile.email,
          phone: nextProfile.phone,
          address: nextProfile.address,
          departmentId: currentStudent.departmentId,
          semester: currentStudent.semester,
          enrollmentDate: currentStudent.enrollmentDate,
          department: currentStudent.department,
          cgpa: currentStudent.cgpa,
          avatar: currentStudent.avatar,
          __local: true,
        };
        if (index >= 0) {
          const next = prev.slice();
          next[index] = localRow;
          return next;
        }
        return [...prev, localRow];
      });
      addToast({ type: 'error', message: error?.message || 'Unable to save profile changes.' });
    }
  };

  const student = { ...initialStudent, ...profile };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
          <p className="text-gray-500">Manage your personal information</p>
        </div>
        <div className="flex items-center gap-3">
          <DataSourceBadge source={source} />
          <Button onClick={() => {
            if (editing) {
              setFormData({ ...profile });
            }
            setEditing(!editing);
          }}>
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
        </div>
      </div>

      {loading && <ApiLoadingState label="Loading profile..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && students.length === 0 && <ApiEmptyState label="No student profile available." />}

      {!loading && !error && students.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card>
              <Card.Body className="p-6 text-center">
                <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4 border border-gray-200">
                  <Avatar src={student.avatar} name={student.name || 'Student'} size="xl" />
                </div>
                <h3 className="font-bold text-gray-900">
                  {student.name || 'Unavailable'}
                  {student.__local && <LocalBadge className="ml-2 align-middle" />}
                </h3>
                <p className="text-gray-500 text-sm">{student.usn || '—'}</p>
                <Badge variant="info" className="mt-3 text-xs">Active Student</Badge>
              </Card.Body>
            </Card>

            <Card className="mt-4">
              <Card.Body className="p-4">
                <h3 className="font-semibold text-gray-900 mb-4">Academic Info</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <GraduationCap className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="text-sm text-gray-600">Department:</span>
                    <span className="ml-auto text-sm font-medium text-gray-800">{student.department || 'Unavailable'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="text-sm text-gray-600">Semester:</span>
                    <span className="ml-auto text-sm font-medium text-gray-800">{student.semester || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="text-sm text-gray-600">Enrollment Date:</span>
                    <span className="ml-auto text-sm font-medium text-gray-800">{student.enrollmentDate || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-4 h-4 text-gray-400 shrink-0">📊</span>
                    <span className="text-sm text-gray-600">CGPA:</span>
                    <span className="ml-auto text-sm font-medium text-gray-800">{student.cgpa || '—'}</span>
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
                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setFormData({ ...profile });
                        setEditing(false);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleSave}
                    >
                      Save Changes
                    </Button>
                  </div>
                )}

                {!editing && (
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 min-w-0">
                      <User className="w-4 h-4 shrink-0" />
                      <span className="truncate">{student.name || 'Unavailable'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 min-w-0">
                      <Mail className="w-4 h-4 shrink-0" />
                      <span className="truncate">{student.email || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 min-w-0">
                      <Phone className="w-4 h-4 shrink-0" />
                      <span className="truncate">{student.phone || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 min-w-0">
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span className="truncate">{student.address || '—'}</span>
                    </div>
                  </div>
                )}

                <p className="mt-4 text-xs text-gray-400 italic">
                  Note: Changes not confirmed by the server are marked LOCAL on this device.
                </p>
              </Card.Body>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
