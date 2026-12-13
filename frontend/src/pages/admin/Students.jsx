import { useState } from 'react';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapDepartment, mapStudent } from '../../api/adapters';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Avatar from '../../components/ui/Avatar';
import Modal from '../../components/ui/Modal';
import DataTable from '../../components/ui/DataTable';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const EMPTY_STUDENT = {
  name: '',
  usn: '',
  email: '',
  department: '',
  semester: '1',
  phone: '',
  status: 'Active',
  initialPassword: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

const splitName = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  const firstName = parts.shift() || '';
  return { firstName, lastName: parts.join(' ') };
};

const stripLocal = (row) => {
  const next = { ...row };
  delete next.__local;
  delete next.__localAction;
  delete next.initialPassword;
  return next;
};

export default function AdminStudents() {
  const { addToast } = useToast();
  const {
    data: departments,
    loading: departmentsLoading,
    error: departmentsError,
    source: departmentsSource,
    retry: retryDepartments,
  } = useApiData('/api/departments', [], mapDepartment);
  const {
    data: students,
    setData: setStudents,
    loading: studentsLoading,
    error: studentsError,
    source: studentsSource,
    retry: retryStudents,
  } = useApiData('/api/students', [], mapStudent);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_STUDENT);
  const [errors, setErrors] = useState({});

  const pageLoading = departmentsLoading || studentsLoading;
  const pageError = departmentsError || studentsError;
  const pageSource = [studentsSource, departmentsSource].includes('none')
    ? 'none'
    : [studentsSource, departmentsSource].includes('demo')
      ? 'demo'
      : null;
  const retryAll = () => {
    if (studentsError) retryStudents();
    if (departmentsError) retryDepartments();
  };
  const showTable = students.length > 0 || !pageError;

  const openAdd = () => {
    setForm({ ...EMPTY_STUDENT, department: departments[0]?.name || '' });
    setErrors({});
    setEditing('new');
  };

  const openEdit = (student) => {
    setForm(stripLocal({ ...student }));
    setErrors({});
    setEditing(student.id);
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    const isNew = editing === 'new';
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Full name is required.';
    if (!form.usn.trim()) nextErrors.usn = 'USN is required.';
    if (form.email && !EMAIL_PATTERN.test(form.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (isNew && !form.initialPassword) {
      nextErrors.initialPassword = 'Initial password is required.';
    } else if (isNew && !PASSWORD_PATTERN.test(form.initialPassword)) {
      nextErrors.initialPassword = 'Use 8-72 characters with at least one letter and one digit.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      addToast({ message: 'Please correct the highlighted fields.', type: 'error' });
      return;
    }
    const existingStudent = students.find((student) => student.id === editing);
    const optimisticStudent = isNew
      ? { ...form, id: `STU-${Date.now()}` }
      : { ...existingStudent, ...form };
    delete optimisticStudent.initialPassword;
    const { firstName, lastName } = splitName(form.name);
    const departmentId = departments.find((department) => department.name === form.department)?.id ?? form.departmentId;
    const payload = {
      usn: form.usn,
      firstName,
      lastName,
      email: form.email || `${form.usn.toLowerCase()}@gmu.edu`,
      phone: form.phone,
      departmentId,
      semester: Number(form.semester),
      enrollmentDate: form.enrollmentDate || null,
      status: form.status,
      ...(isNew ? { initialPassword: form.initialPassword } : {}),
    };
    try {
      const response = isNew
        ? await api.post('/api/students', payload)
        : await api.put(`/api/students/${editing}`, payload);
      const savedStudent = response ? mapStudent(response) : stripLocal(optimisticStudent);
      setStudents((prev) =>
        isNew
          ? [savedStudent, ...prev]
          : prev.map((student) => (student.id === editing ? savedStudent : student))
      );
      addToast({
        message: isNew ? `${form.name} added to student records.` : `${form.name} updated successfully.`,
        type: 'success',
      });
    } catch (error) {
      addToast({ message: error?.message || `Unable to save ${form.name}.`, type: 'error' });
      return;
    }
    setEditing(null);
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Delete ${student.name}? This may fail if related records exist.`)) return;
    try {
      await api.del(`/api/students/${student.id}`);
      setStudents((prev) => prev.filter((item) => item.id !== student.id));
      addToast({ message: `${student.name} removed.`, type: 'success' });
    } catch (error) {
      addToast({ message: error?.message || `Unable to delete ${student.name}.`, type: 'error' });
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Student',
      render: (_, student) => (
        <div className="flex items-center gap-3">
          <Avatar src={student.avatar} name={student.name} size="sm" />
          <span className="whitespace-nowrap font-medium text-gmu-charcoal">{student.name}</span>
        </div>
      ),
    },
    { key: 'usn', label: 'USN', render: (value) => <span className="font-mono text-xs">{value}</span> },
    { key: 'department', label: 'Department' },
    { key: 'semester', label: 'Semester', render: (value) => `Semester ${value}` },
    { key: 'email', label: 'Email' },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={value === 'Active' ? 'success' : 'warning'} className="text-xs">
          {value || 'Active'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (_, student) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openEdit(student)} aria-label={`Edit ${student.name}`}>
            <Edit2 className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            onClick={() => handleDelete(student)}
            aria-label={`Delete ${student.name}`}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Student Management</h1>
          <p className="mt-1 text-sm text-gmu-muted">Manage student records and enrollment</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={pageSource} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="mr-2 h-4 w-4" />
            Add Student
          </Button>
        </div>
      </div>

      {pageLoading ? (
        <ApiLoadingState label="Loading students..." />
      ) : (
        <>
          {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load student records." />}
          {students.length === 0 && !pageError ? (
            <ApiEmptyState label="No student records found." />
          ) : showTable ? (
            <DataTable
              columns={columns}
              data={students}
              searchable
              sortable
              filterKey="department"
              filterOptions={departmentsError ? [] : departments.map((dept) => dept.name)}
              pageSize={8}
              emptyLabel="No students match the current filters"
            />
          ) : null}
        </>
      )}

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Student' : 'Edit Student'}
      >
        <form onSubmit={handleSave} className="space-y-1" noValidate>
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Input id="student-name" label="Full Name" value={form.name} onChange={updateField('name')} error={errors.name} required />
            <Input id="student-usn" label="USN" value={form.usn} onChange={updateField('usn')} error={errors.usn} required />
            <Input id="student-email" label="Email" type="email" value={form.email} onChange={updateField('email')} error={errors.email} />
            <Input id="student-phone" label="Phone" value={form.phone} onChange={updateField('phone')} />
            {editing === 'new' && (
              <Input
                id="student-initial-password"
                label="Initial Password"
                type="password"
                value={form.initialPassword}
                onChange={updateField('initialPassword')}
                error={errors.initialPassword}
                placeholder="8-72 chars, letter and digit"
                autoComplete="new-password"
                required
              />
            )}
            <div className="mb-4">
              <label htmlFor="student-department" className="mb-1 block text-sm font-medium text-gmu-charcoal">Department</label>
              <select
                id="student-department"
                value={form.department}
                onChange={updateField('department')}
                className="block w-full rounded-md border border-gmu-border px-3 py-2 text-sm text-gmu-charcoal focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              >
                {departmentsError && <option value="" disabled>Departments unavailable</option>}
                {!departmentsError && departments.map((dept) => (
                  <option key={dept.id} value={dept.name}>{dept.name}</option>
                ))}
              </select>
            </div>
            <Input id="student-semester" label="Semester" type="number" min="1" max="8" value={form.semester} onChange={updateField('semester')} />
          </div>
          <div className="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Student</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
