import { useState } from 'react';
import { MOCK_ACADEMIC_YEAR } from '../../data/mockData';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapDepartment, mapFaculty, mapTimetable } from '../../api/adapters';
import { DEMO_MODE } from '../../config/runtime';
import { defaultAcademicYear, defaultSemester } from '../../utils/timetable';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const MOCK_TIMETABLE_SLOTS = DEMO_MODE
  ? MOCK_TIMETABLE.map((slot) => {
    const courseCode = slot.courseCode.replace(/L$/, '');
    return {
      ...slot,
      department: [].find((course) => course.code === courseCode)?.department || MOCK_DEPARTMENTS[0].name,
    };
  })
  : [];

const slotKey = (slot) => slot.id || `${slot.department}-${slot.day}-${slot.time}`;

const withSlotDetails = (slot, courses, departments, lookupsFailed) => {
  const courseCode = String(slot.courseCode || '').replace(/L$/, '');
  const course = courses.find(
    (item) => item.code === courseCode || item.code === slot.courseCode || String(item.id) === String(slot.courseId)
  );
  return {
    ...slot,
    department: slot.department || course?.department || (lookupsFailed ? 'Unavailable' : departments[0]?.name || ''),
    subject: slot.subject || course?.name || (lookupsFailed ? 'Unavailable' : ''),
    faculty: typeof slot.faculty === 'string' ? slot.faculty : (lookupsFailed ? 'Unavailable' : ''),
  };
};

const splitTimeRange = (time) => {
  const [startTime, endTime] = String(time || '').split(/\s*-\s*/);
  return { startTime, endTime: endTime || startTime };
};

const EMPTY_SLOT = {
  department: '',
  day: 'Monday',
  time: '',
  subject: '',
  classroom: '',
  faculty: '',
  courseCode: '',
  academicYear: '',
  semester: '',
};

const stripLocal = (row) => {
  const next = { ...row };
  delete next.__local;
  delete next.__localAction;
  return next;
};

export default function AdminTimetable() {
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
    loading: coursesLoading,
    error: coursesError,
    source: coursesSource,
    retry: retryCourses,
  } = useApiData('/api/courses', [], mapCourse);
  const {
    data: slots,
    setData: setSlots,
    loading: slotsLoading,
    error: slotsError,
    source: slotsSource,
    retry: retrySlots,
  } = useApiData('/api/timetable', [], mapTimetable);
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [dayFilter, setDayFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SLOT);

  const pageLoading = departmentsLoading || facultyLoading || coursesLoading || slotsLoading;
  const pageError = departmentsError || facultyError || coursesError || slotsError;
  const pageSource = [slotsSource, departmentsSource, facultySource, coursesSource].includes('none')
    ? 'none'
    : [slotsSource, departmentsSource, facultySource, coursesSource].includes('demo')
      ? 'demo'
      : null;
  const retryAll = () => {
    if (slotsError) retrySlots();
    if (departmentsError) retryDepartments();
    if (facultyError) retryFaculty();
    if (coursesError) retryCourses();
  };
  const lookupsFailed = Boolean(departmentsError || facultyError || coursesError);
  const showTable = slots.length > 0 || !pageError;

  const visibleSlots = slots
    .map((slot) => withSlotDetails(slot, courses, departments, lookupsFailed))
    .filter(
      (slot) =>
        (departmentFilter === 'all' || slot.department === departmentFilter) &&
        (dayFilter === 'all' || slot.day === dayFilter)
    );

  const openAdd = () => {
    setForm({
      ...EMPTY_SLOT,
      department: departments[0]?.name || '',
      academicYear: defaultAcademicYear(slots, DEMO_MODE, MOCK_ACADEMIC_YEAR),
      semester: defaultSemester(slots, courses, DEMO_MODE, ''),
    });
    setEditing('new');
  };

  const openEdit = (slot) => {
    setForm(stripLocal({ ...slot }));
    setEditing(slotKey(slot));
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    const semesterNumber = Number(form.semester);
    if (!form.subject.trim() || !form.time.trim()) {
      addToast({ message: 'Subject and time are required.', type: 'error' });
      return;
    }
    if (!String(form.academicYear || '').trim() || !Number.isInteger(semesterNumber) || semesterNumber < 1 || semesterNumber > 12) {
      addToast({ message: 'Academic year and a semester between 1 and 12 are required.', type: 'error' });
      return;
    }
    const isNew = editing === 'new';
    const optimisticSlot = isNew
      ? { ...form, id: `slot-${Date.now()}`, __local: true }
      : { ...form, id: slots.find((slot) => slotKey(slot) === editing)?.id, __local: true };
    const courseCode = String(form.courseCode || '').replace(/L$/, '');
    const matchingCourse = courses.find(
      (course) => course.code === courseCode || course.code === form.courseCode || String(course.id) === String(form.courseId)
    );
    const matchingFaculty = faculty.find((member) => member.name === form.faculty)
      || faculty.find((member) => String(member.id) === String(form.facultyId));
    const { startTime, endTime } = splitTimeRange(form.time);
    const payload = {
      courseId: matchingCourse?.id ?? form.courseId,
      facultyId: matchingFaculty?.id ?? form.facultyId,
      dayOfWeek: form.day,
      startTime,
      endTime,
      room: form.classroom,
      semester: semesterNumber,
      academicYear: String(form.academicYear).trim(),
      section: form.section || 'A',
    };
    try {
      const response = isNew
        ? await api.post('/api/timetable', payload)
        : await api.put(`/api/timetable/${optimisticSlot.id}`, payload);
      const savedSlot = {
        ...(response ? mapTimetable(response) : stripLocal(optimisticSlot)),
        department: departmentsError ? 'Unavailable' : form.department,
        day: form.day,
        time: form.time,
        subject: form.subject,
        classroom: form.classroom,
        faculty: facultyError ? 'Unavailable' : form.faculty,
        courseCode: form.courseCode,
      };
      setSlots((prev) =>
        isNew
          ? [...prev, savedSlot]
          : prev.map((slot) => (slotKey(slot) === editing ? savedSlot : slot))
      );
      addToast({
        message: isNew ? `${form.subject} added to the timetable.` : `${form.subject} timetable entry updated.`,
        type: 'success',
      });
    } catch {
      if (!DEMO_MODE) {
        addToast({ message: `Unable to save ${form.subject}. Please try again.`, type: 'error' });
        return;
      }
      setSlots((prev) =>
        isNew
          ? [...prev, optimisticSlot]
          : prev.map((slot) => (slotKey(slot) === editing ? optimisticSlot : slot))
      );
      addToast({ message: `${form.subject} saved in demo/offline mode.`, type: 'warning' });
    }
    setEditing(null);
  };

  const handleDelete = async (slot) => {
    try {
      if (!slot.id) throw new Error('Timetable entry id is unavailable');
      await api.del(`/api/timetable/${slot.id}`);
      setSlots((prev) => prev.filter((item) => slotKey(item) !== slotKey(slot)));
      addToast({ message: `${slot.subject} removed from the timetable.`, type: 'warning' });
    } catch {
      if (!DEMO_MODE) {
        addToast({ message: `Unable to delete ${slot.subject}. Please try again.`, type: 'error' });
        return;
      }
      setSlots((prev) => prev.map((item) => (
        slotKey(item) === slotKey(slot) ? { ...stripLocal(item), __local: true, __localAction: 'delete' } : item
      )));
      addToast({ message: `${slot.subject} delete not saved.`, type: 'warning' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Timetable Management</h1>
          <p className="text-gray-500">Manage class timetables across departments</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={pageSource} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Add Slot
          </Button>
        </div>
      </div>

      {pageLoading ? (
        <ApiLoadingState label="Loading timetable..." />
      ) : (
        <>
          {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load timetable data." />}
          {slots.length === 0 && !pageError ? (
            <ApiEmptyState label="No timetable slots found." />
          ) : showTable ? (
            <Card>
              <Card.Header className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-semibold text-gray-900">Class Timetable Overview</h3>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={departmentFilter}
                      onChange={(event) => setDepartmentFilter(event.target.value)}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Departments</option>
                      {departmentsError && <option value="" disabled>Departments unavailable</option>}
                      {!departmentsError && departments.map((dept) => (
                        <option key={dept.id} value={dept.name}>{dept.name}</option>
                      ))}
                    </select>
                    <select
                      value={dayFilter}
                      onChange={(event) => setDayFilter(event.target.value)}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Days</option>
                      {DAYS.map((day) => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card.Header>
              <Card.Body>
                {visibleSlots.length === 0 ? (
                  <ApiEmptyState label="No timetable slots found." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[860px] text-left">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Department</th>
                          <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Day</th>
                          <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Time</th>
                          <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Subject</th>
                          <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Classroom</th>
                          <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Faculty</th>
                          <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleSlots.map((slot) => (
                          <tr key={slotKey(slot)} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 text-sm font-medium text-gray-800">{slot.department}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{slot.day}</td>
                            <td className="px-4 py-3 text-sm text-gray-600 font-mono">{slot.time}</td>
                            <td className="px-4 py-3 text-sm text-gray-800">
                              <span className="inline-flex flex-wrap items-center gap-2">
                                <span>{slot.subject}</span>
                                {slot.__local && <LocalBadge />}
                                {slot.__localAction === 'delete' && <Badge variant="danger" className="text-xs">delete not saved</Badge>}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600 font-mono">{slot.classroom}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{slot.faculty}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => openEdit(slot)} aria-label={`Edit ${slot.subject}`}>
                                  <Edit2 className="w-3 h-3" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-red-500 hover:bg-red-50"
                                  onClick={() => handleDelete(slot)}
                                  aria-label={`Delete ${slot.subject}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card.Body>
            </Card>
          ) : null}
        </>
      )}

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Timetable Slot' : 'Edit Timetable Slot'}
      >
        <form onSubmit={handleSave} className="space-y-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <div>
              <label htmlFor="slot-department" className="mb-1 block text-sm font-medium text-gray-700">Department</label>
              <select
                id="slot-department"
                value={form.department}
                onChange={updateField('department')}
                className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {departmentsError && <option value="" disabled>Departments unavailable</option>}
                {!departmentsError && departments.map((dept) => (
                  <option key={dept.id} value={dept.name}>{dept.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="slot-day" className="mb-1 block text-sm font-medium text-gray-700">Day</label>
              <select
                id="slot-day"
                value={form.day}
                onChange={updateField('day')}
                className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {DAYS.map((day) => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </div>
            <Input id="slot-time" label="Time" placeholder="09:00 - 10:30" value={form.time} onChange={updateField('time')} required />
            <Input id="slot-subject" label="Subject" value={form.subject} onChange={updateField('subject')} required />
            <Input id="slot-classroom" label="Classroom" value={form.classroom} onChange={updateField('classroom')} />
            <Input id="slot-faculty" label="Faculty" value={form.faculty} onChange={updateField('faculty')} />
            <Input id="slot-code" label="Course Code" value={form.courseCode} onChange={updateField('courseCode')} />
            <Input id="slot-academic-year" label="Academic Year" placeholder="2025-26" value={form.academicYear} onChange={updateField('academicYear')} required />
            <Input id="slot-semester" label="Semester" type="number" min="1" max="12" value={form.semester} onChange={updateField('semester')} required />
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Slot</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
