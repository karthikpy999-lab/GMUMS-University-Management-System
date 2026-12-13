import { useState } from 'react';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapDepartment, mapFaculty } from '../../api/adapters';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import DataTable from '../../components/ui/DataTable';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const EMPTY_COURSE = {
  code: '',
  name: '',
  department: '',
  faculty: '',
  credits: '3',
  semester: '1',
  studentCount: '0',
};

const stripLocal = (row) => {
  const next = { ...row };
  delete next.__local;
  delete next.__localAction;
  return next;
};

export default function AdminCourses() {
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
    loading: facultyLoading,
    error: facultyError,
    source: facultySource,
    retry: retryFaculty,
  } = useApiData('/api/faculty', [], mapFaculty);
  const {
    data: courses,
    setData: setCourses,
    loading: coursesLoading,
    error: coursesError,
    source: coursesSource,
    retry: retryCourses,
  } = useApiData('/api/courses', [], mapCourse);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COURSE);
  const [errors, setErrors] = useState({});

  const pageLoading = departmentsLoading || facultyLoading || coursesLoading;
  const pageError = departmentsError || facultyError || coursesError;
  const pageSource = [coursesSource, departmentsSource, facultySource].includes('none')
    ? 'none'
    : [coursesSource, departmentsSource, facultySource].includes('demo')
      ? 'demo'
      : null;
  const retryAll = () => {
    if (coursesError) retryCourses();
    if (departmentsError) retryDepartments();
    if (facultyError) retryFaculty();
  };
  const showTable = courses.length > 0 || !pageError;

  const openAdd = () => {
    setForm({ ...EMPTY_COURSE, department: departments[0]?.name || '' });
    setErrors({});
    setEditing('new');
  };

  const openEdit = (course) => {
    setForm(stripLocal({ ...course }));
    setErrors({});
    setEditing(course.id);
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Course name is required.';
    if (!form.code.trim()) nextErrors.code = 'Course code is required.';
    const credits = Number(form.credits);
    const semester = Number(form.semester);
    const studentCount = Number(form.studentCount);
    if (!Number.isInteger(credits) || credits < 1 || credits > 6) nextErrors.credits = 'Credits must be between 1 and 6.';
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) nextErrors.semester = 'Semester must be between 1 and 8.';
    if (!Number.isInteger(studentCount) || studentCount < 0) nextErrors.studentCount = 'Enrollment cannot be negative.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      addToast({ message: 'Please correct the highlighted fields.', type: 'error' });
      return;
    }
    const isNew = editing === 'new';
    const existingCourse = courses.find((course) => course.id === editing);
    const optimisticCourse = isNew
      ? { ...form, id: `c-${Date.now()}` }
      : { ...existingCourse, ...form, studentCount };
    const departmentId = departments.find((department) => department.name === form.department)?.id ?? form.departmentId;
    const facultyMember = faculty.find((member) => member.name === form.faculty)
      || faculty.find((member) => String(member.id) === String(form.facultyId));
    const payload = {
      code: form.code,
      name: form.name,
      departmentId,
      facultyId: facultyMember?.id ?? form.facultyId ?? null,
      credits,
      semester,
      description: form.description || '',
    };
    try {
      const response = isNew
        ? await api.post('/api/courses', payload)
        : await api.put(`/api/courses/${editing}`, payload);
      const savedCourse = {
        ...(response ? mapCourse(response) : stripLocal(optimisticCourse)),
        department: departmentsError ? '—' : form.department,
        faculty: facultyError ? '—' : form.faculty,
        studentCount,
      };
      setCourses((prev) =>
        isNew
          ? [savedCourse, ...prev]
          : prev.map((course) => (course.id === editing ? savedCourse : course))
      );
      addToast({
        message: isNew ? `${form.code} added to the course catalog.` : `${form.code} updated successfully.`,
        type: 'success',
      });
    } catch (error) {
      addToast({ message: error?.message || `Unable to save ${form.code}.`, type: 'error' });
      return;
    }
    setEditing(null);
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete ${course.code}? This may fail if related records exist.`)) return;
    try {
      await api.del(`/api/courses/${course.id}`);
      setCourses((prev) => prev.filter((item) => item.id !== course.id));
      addToast({ message: `${course.code} deleted.`, type: 'success' });
    } catch (error) {
      addToast({ message: error?.message || `Unable to delete ${course.code}.`, type: 'error' });
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Course',
      render: (value, course) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="font-medium text-gmu-charcoal">{value}</span>
        </span>
      ),
    },
    { key: 'code', label: 'Code', render: (value) => <span className="font-mono text-xs">{value}</span> },
    { key: 'department', label: 'Department' },
    { key: 'faculty', label: 'Faculty', render: (value) => value || 'Not assigned' },
    { key: 'credits', label: 'Credits' },
    { key: 'semester', label: 'Semester' },
    { key: 'studentCount', label: 'Students' },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (_, course) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openEdit(course)} aria-label={`Edit ${course.name}`}>
            <Edit2 className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            onClick={() => handleDelete(course)}
            aria-label={`Delete ${course.name}`}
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
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Course Management</h1>
          <p className="mt-1 text-sm text-gmu-muted">Manage university courses and curriculum</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={pageSource} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="mr-2 h-4 w-4" />
            Add Course
          </Button>
        </div>
      </div>

      {pageLoading ? (
        <ApiLoadingState label="Loading courses..." />
      ) : (
        <>
          {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load course records." />}
          {courses.length === 0 && !pageError ? (
            <ApiEmptyState label="No courses found." />
          ) : showTable ? (
            <DataTable
              columns={columns}
              data={courses}
              searchable
              sortable
              filterKey="department"
              filterOptions={departmentsError ? [] : departments.map((dept) => dept.name)}
              pageSize={8}
              emptyLabel="No courses match the current filters"
            />
          ) : null}
        </>
      )}

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Course' : 'Edit Course'}
      >
        <form onSubmit={handleSave} className="space-y-1" noValidate>
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Input id="course-code" label="Course Code" value={form.code} onChange={updateField('code')} error={errors.code} required />
            <Input id="course-name" label="Course Name" value={form.name} onChange={updateField('name')} error={errors.name} required />
            <div className="mb-4">
              <label htmlFor="course-department" className="mb-1 block text-sm font-medium text-gmu-charcoal">Department</label>
              <select
                id="course-department"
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
            <Input id="course-faculty" label="Faculty" value={form.faculty} onChange={updateField('faculty')} />
            <Input id="course-credits" label="Credits" type="number" min="1" max="6" value={form.credits} onChange={updateField('credits')} error={errors.credits} />
            <Input id="course-semester" label="Semester" type="number" min="1" max="8" value={form.semester} onChange={updateField('semester')} error={errors.semester} />
            <Input id="course-students" label="Enrolled Students" type="number" min="0" value={form.studentCount} onChange={updateField('studentCount')} error={errors.studentCount} />
          </div>
          <div className="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Course</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
