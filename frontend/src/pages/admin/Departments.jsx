import { useState } from 'react';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapDepartment } from '../../api/adapters';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import DataTable from '../../components/ui/DataTable';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const EMPTY_DEPARTMENT = { name: '', code: '', head: '' };

const stripLocal = (row) => {
  const next = { ...row };
  delete next.__local;
  delete next.__localAction;
  return next;
};

export default function AdminDepartments() {
  const { addToast } = useToast();
  const {
    data: departments,
    setData: setDepartments,
    loading,
    error,
    source,
    retry,
  } = useApiData('/api/departments', [], mapDepartment);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_DEPARTMENT);
  const [errors, setErrors] = useState({});

  const showTable = departments.length > 0 || !error;

  const openAdd = () => {
    setForm({ ...EMPTY_DEPARTMENT });
    setErrors({});
    setEditing('new');
  };

  const openEdit = (department) => {
    setForm(stripLocal({ ...department }));
    setErrors({});
    setEditing(department.id);
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Department name is required.';
    if (!form.code.trim()) nextErrors.code = 'Department code is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      addToast({ message: 'Please correct the highlighted fields.', type: 'error' });
      return;
    }
    const isNew = editing === 'new';
    const existingDepartment = departments.find((department) => department.id === editing);
    const optimisticDepartment = isNew
      ? { ...form, id: `dept-${Date.now()}`, facultyCount: 0, studentCount: 0 }
      : { ...existingDepartment, ...form, id: editing };
    const cleanForm = stripLocal(form);
    try {
      const response = isNew
        ? await api.post('/api/departments', cleanForm)
        : await api.put(`/api/departments/${editing}`, cleanForm);
      const savedDepartment = response ? mapDepartment(response) : stripLocal(optimisticDepartment);
      setDepartments((prev) =>
        isNew
          ? [...prev, savedDepartment]
          : prev.map((department) => (department.id === editing ? savedDepartment : department))
      );
      addToast({
        message: isNew ? `${form.name} department created.` : `${form.name} department updated.`,
        type: 'success',
      });
    } catch {
      setDepartments((prev) =>
        isNew
          ? [...prev, optimisticDepartment]
          : prev.map((department) => (department.id === editing ? optimisticDepartment : department))
      );
      addToast({
        message: `${form.name} department saved in offline/fallback mode.`,
        type: 'warning',
      });
    }
    setEditing(null);
  };

  const handleDelete = async (department) => {
    if (!window.confirm(`Delete ${department.name}? This may fail if related records exist.`)) return;
    try {
      await api.del(`/api/departments/${department.id}`);
      setDepartments((prev) => prev.filter((item) => item.id !== department.id));
      addToast({ message: `${department.name} department removed.`, type: 'success' });
    } catch (error) {
      addToast({ message: error?.message || `Unable to delete ${department.name}.`, type: 'error' });
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Department',
      render: (value, department) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="font-medium text-gmu-charcoal">{value}</span>
        </span>
      ),
    },
    { key: 'code', label: 'Code', render: (value) => <span className="font-mono text-xs">{value}</span> },
    { key: 'head', label: 'Head of Department', render: (value) => value || 'Not assigned' },
    { key: 'facultyCount', label: 'Faculty' },
    { key: 'studentCount', label: 'Students' },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (_, department) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openEdit(department)} aria-label={`Edit ${department.name}`}>
            <Edit2 className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            onClick={() => handleDelete(department)}
            aria-label={`Delete ${department.name}`}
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
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Department Management</h1>
          <p className="mt-1 text-sm text-gmu-muted">Manage university departments</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={source} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="mr-2 h-4 w-4" />
            Add Department
          </Button>
        </div>
      </div>

      {loading ? (
        <ApiLoadingState label="Loading departments..." />
      ) : (
        <>
          {error && <ApiErrorState error={error} onRetry={retry} label="Unable to load departments." />}
          {departments.length === 0 && !error ? (
            <ApiEmptyState label="No departments found." />
          ) : showTable ? (
            <DataTable
              columns={columns}
              data={departments}
              searchable
              sortable
              pageSize={8}
              emptyLabel="No departments match your search"
            />
          ) : null}
        </>
      )}

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Department' : 'Edit Department'}
      >
        <form onSubmit={handleSave} className="space-y-1" noValidate>
          <Input id="department-name" label="Department Name" value={form.name} onChange={updateField('name')} error={errors.name} required />
          <Input id="department-code" label="Code" value={form.code} onChange={updateField('code')} error={errors.code} required />
          <Input id="department-head" label="Head of Department" value={form.head} onChange={updateField('head')} />
          <div className="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Department</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
