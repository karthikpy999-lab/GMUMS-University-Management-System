import { useState } from 'react';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapDepartment, mapFaculty } from '../../api/adapters';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Avatar from '../../components/ui/Avatar';
import Modal from '../../components/ui/Modal';
import DataTable from '../../components/ui/DataTable';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const EMPTY_FACULTY = {
  name: '',
  employeeId: '',
  email: '',
  department: '',
  designation: 'Assistant Professor',
  phone: '',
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

export default function AdminFaculty() {
  const { addToast } = useToast();
  const {
    data: departments,
    loading: departmentsLoading,
    error: departmentsError,
    source: departmentsSource,
    retry: retryDepartments,
  } = useApiData('/api/departments', [], mapDepartment);
  const {
    data: faculty,
    setData: setFaculty,
    loading: facultyLoading,
    error: facultyError,
    source: facultySource,
    retry: retryFaculty,
  } = useApiData('/api/faculty', [], mapFaculty);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FACULTY);
  const [errors, setErrors] = useState({});

  const pageLoading = departmentsLoading || facultyLoading;
  const pageError = departmentsError || facultyError;
  const pageSource = [facultySource, departmentsSource].includes('none')
    ? 'none'
    : [facultySource, departmentsSource].includes('demo')
      ? 'demo'
      : null;
  const retryAll = () => {
    if (facultyError) retryFaculty();
    if (departmentsError) retryDepartments();
  };
  const showTable = faculty.length > 0 || !pageError;

  const openAdd = () => {
    setForm({ ...EMPTY_FACULTY, department: departments[0]?.name || '' });
    setErrors({});
    setEditing('new');
  };

  const openEdit = (member) => {
    setForm(stripLocal({ ...member }));
    setErrors({});
    setEditing(member.id);
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    const isNew = editing === 'new';
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Full name is required.';
    if (!form.employeeId.trim()) nextErrors.employeeId = 'Employee ID is required.';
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
    const existingMember = faculty.find((member) => member.id === editing);
    const optimisticMember = isNew
      ? { ...form, id: `FAC-${Date.now()}`, totalCourses: 0, totalStudents: 0 }
      : { ...existingMember, ...form };
    delete optimisticMember.initialPassword;
    const { firstName, lastName } = splitName(form.name);
    const departmentId = departments.find((department) => department.name === form.department)?.id ?? form.departmentId;
    const payload = {
      employeeId: form.employeeId,
      firstName,
      lastName,
      email: form.email || `${form.employeeId.toLowerCase()}@gmu.edu`,
      phone: form.phone,
      departmentId,
      designation: form.designation,
      joinDate: form.joinDate || null,
      ...(isNew ? { initialPassword: form.initialPassword } : {}),
    };
    try {
      const response = isNew
        ? await api.post('/api/faculty', payload)
        : await api.put(`/api/faculty/${editing}`, payload);
      const savedMember = response ? mapFaculty(response) : stripLocal(optimisticMember);
      setFaculty((prev) =>
        isNew
          ? [savedMember, ...prev]
          : prev.map((member) => (member.id === editing ? savedMember : member))
      );
      addToast({
        message: isNew ? `${form.name} added to faculty records.` : `${form.name} updated successfully.`,
        type: 'success',
      });
    } catch (error) {
      addToast({ message: error?.message || `Unable to save ${form.name}.`, type: 'error' });
      return;
    }
    setEditing(null);
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Delete ${member.name}? This may fail if related records exist.`)) return;
    try {
      await api.del(`/api/faculty/${member.id}`);
      setFaculty((prev) => prev.filter((item) => item.id !== member.id));
      addToast({ message: `${member.name} removed.`, type: 'success' });
    } catch (error) {
      addToast({ message: error?.message || `Unable to delete ${member.name}.`, type: 'error' });
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Faculty',
      render: (_, member) => (
        <div className="flex items-center gap-3">
          <Avatar src={member.avatar} name={member.name} size="sm" />
          <span className="whitespace-nowrap font-medium text-gmu-charcoal">{member.name}</span>
        </div>
      ),
    },
    { key: 'employeeId', label: 'Employee ID', render: (value) => <span className="font-mono text-xs">{value}</span> },
    { key: 'department', label: 'Department' },
    { key: 'designation', label: 'Designation' },
    { key: 'email', label: 'Email' },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (_, member) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openEdit(member)} aria-label={`Edit ${member.name}`}>
            <Edit2 className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            onClick={() => handleDelete(member)}
            aria-label={`Delete ${member.name}`}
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
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Faculty Management</h1>
          <p className="mt-1 text-sm text-gmu-muted">Manage faculty records and assignments</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={pageSource} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="mr-2 h-4 w-4" />
            Add Faculty
          </Button>
        </div>
      </div>

      {pageLoading ? (
        <ApiLoadingState label="Loading faculty..." />
      ) : (
        <>
          {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load faculty records." />}
          {faculty.length === 0 && !pageError ? (
            <ApiEmptyState label="No faculty records found." />
          ) : showTable ? (
            <DataTable
              columns={columns}
              data={faculty}
              searchable
              sortable
              filterKey="department"
              filterOptions={departmentsError ? [] : departments.map((dept) => dept.name)}
              pageSize={8}
              emptyLabel="No faculty match the current filters"
            />
          ) : null}
        </>
      )}

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Faculty' : 'Edit Faculty'}
      >
        <form onSubmit={handleSave} className="space-y-1" noValidate>
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Input id="faculty-name" label="Full Name" value={form.name} onChange={updateField('name')} error={errors.name} required />
            <Input id="faculty-employee-id" label="Employee ID" value={form.employeeId} onChange={updateField('employeeId')} error={errors.employeeId} required />
            <Input id="faculty-email" label="Email" type="email" value={form.email} onChange={updateField('email')} error={errors.email} />
            <Input id="faculty-phone" label="Phone" value={form.phone} onChange={updateField('phone')} />
            {editing === 'new' && (
              <Input
                id="faculty-initial-password"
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
            <Input id="faculty-designation" label="Designation" value={form.designation} onChange={updateField('designation')} />
            <div className="mb-4">
              <label htmlFor="faculty-department" className="mb-1 block text-sm font-medium text-gmu-charcoal">Department</label>
              <select
                id="faculty-department"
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
          </div>
          <div className="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Faculty</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
