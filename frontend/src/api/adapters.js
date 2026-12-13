const avatarFor = (seed) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(seed || 'GMU')}&background=542522&color=E3B559`;

const fullName = (item) =>
  item?.name || [item?.firstName, item?.lastName].filter(Boolean).join(' ') || 'Unknown';

const departmentName = (item) => item?.department?.name || item?.department || '';

const facultyName = (item) => {
  if (typeof item?.faculty === 'string') return item.faculty;
  return fullName(item?.faculty || {});
};

const dateOnly = (value) => (value ? String(value).slice(0, 10) : '');

const timeRange = (start, end) => {
  if (!start) return '';
  const fmt = (time) => String(time).slice(0, 5);
  return end ? `${fmt(start)} - ${fmt(end)}` : fmt(start);
};

export const mapDepartment = (item) => ({
  ...item,
  name: item?.name || '',
  facultyCount: item?.facultyCount ?? 0,
  studentCount: item?.studentCount ?? 0,
});

export const mapFaculty = (item) => ({
  ...item,
  name: fullName(item),
  firstName: item?.firstName,
  lastName: item?.lastName,
  department: departmentName(item),
  designation: item?.designation || '',
  phone: item?.phone || '',
  joinDate: dateOnly(item?.joinDate),
  totalCourses: item?.totalCourses ?? 0,
  totalStudents: item?.totalStudents ?? 0,
  avatar: item?.avatar || avatarFor(fullName(item)),
});

export const mapStudent = (item) => ({
  ...item,
  name: fullName(item),
  firstName: item?.firstName,
  lastName: item?.lastName,
  department: departmentName(item),
  status: item?.status
    ? item.status.charAt(0).toUpperCase() + item.status.slice(1).toLowerCase()
    : 'Active',
  enrollmentDate: dateOnly(item?.enrollmentDate),
  address: item?.address || '',
  cgpa: item?.cgpa ?? '—',
  attendance: item?.attendance ?? '—',
  avatar: item?.avatar || avatarFor(fullName(item)),
});

export const mapCourse = (item) => ({
  ...item,
  department: departmentName(item),
  faculty: facultyName(item),
  studentCount: item?.studentCount ?? 0,
});

export const mapAnnouncement = (item) => ({
  ...item,
  date: dateOnly(item?.publishedAt || item?.date),
  type: item?.category?.toLowerCase() || item?.type || 'university',
  priority: item?.priority || 'medium',
});

export const mapEvent = (item) => ({
  ...item,
  date: dateOnly(item?.startTime || item?.date),
  venue: item?.location || item?.venue || '',
});

export const mapAssignment = (item) => ({
  ...item,
  course: item?.course?.name || item?.courseName || item?.course || '',
  courseCode: item?.course?.code || item?.courseCode || '',
  dueDate: dateOnly(item?.dueDate),
  status: item?.status || 'pending',
  type: item?.type || 'written',
});

export const mapTimetable = (item) => ({
  ...item,
  day: item?.day || (item?.dayOfWeek ? item.dayOfWeek.charAt(0) + item.dayOfWeek.slice(1).toLowerCase() : ''),
  time: item?.time || timeRange(item?.startTime, item?.endTime),
  subject: item?.subject || item?.course?.name || '',
  faculty: facultyName(item),
  classroom: item?.classroom || item?.room || '',
  courseCode: item?.courseCode || item?.course?.code || '',
});

export const mapExamination = (item) => ({
  ...item,
  course: item?.course?.name || item?.courseName || item?.course || '',
  courseCode: item?.course?.code || item?.courseCode || '',
  date: dateOnly(item?.examDate || item?.date),
  time: item?.time || timeRange(item?.startTime, item?.endTime),
  duration: item?.duration || (item?.durationMinutes ? `${item.durationMinutes} minutes` : ''),
  venue: item?.venue || item?.location || '',
  type: item?.type || item?.examType || '',
});

export const mapResult = (item) => ({
  ...item,
  course: item?.course?.name || item?.courseName || item?.course || '',
  courseCode: item?.course?.code || item?.courseCode || '',
  marks: item?.marks ?? item?.marksObtained ?? 0,
  grade: item?.grade || '',
  credits: item?.credits ?? item?.course?.credits ?? 0,
  semester: item?.semester ?? item?.course?.semester ?? 0,
});

export const mapAttendance = (item) => ({
  ...item,
  courseName: item?.courseName || item?.course?.name || '',
  percentage: item?.percentage ?? 0,
  totalClasses: item?.totalClasses ?? 0,
  attended: item?.attended ?? 0,
});

export const mapNotification = (item) => ({
  ...item,
  read: Boolean(item?.read),
  createdAt: item?.createdAt,
});
