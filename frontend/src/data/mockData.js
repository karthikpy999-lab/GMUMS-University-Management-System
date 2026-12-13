const today = new Date();
const currentYear = today.getFullYear();

const formatDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const addDays = (days) => {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return formatDate(date);
};

const formatAuthDate = (days, hour, minute) => {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const academicYear = `${currentYear - 1}-${currentYear}`;

export const MOCK_USERS = [
  {
    id: "STU001",
    email: "alice.johnson@gmu.edu",
    password: "student123",
    role: "student",
    name: "Alice Johnson",
    usn: "GMU21CS001",
    department: "Computer Science",
    semester: 5,
    avatar: "https://ui-avatars.com/api/?name=Alice+Johnson&background=3b82f6&color=fff",
    phone: "+1 (555) 123-4567",
    address: "123 University Avenue, Campus Residence Hall A",
    enrollmentDate: "2021-08-15",
    cgpa: "3.85",
    attendance: "87.5",
  },
  {
    id: "FAC001",
    email: "dr.sarah.chen@gmu.edu",
    password: "faculty123",
    role: "faculty",
    name: "Dr. Sarah Chen",
    employeeId: "EMP-2018-0042",
    department: "Computer Science",
    designation: "Associate Professor",
    avatar: "https://ui-avatars.com/api/?name=Sarah+Chen&background=10b981&color=fff",
    phone: "+1 (555) 234-5678",
    address: "45 Faculty Lane, Academic Block C",
    joinDate: "2018-01-10",
    totalCourses: 4,
    totalStudents: 120,
  },
  {
    id: "ADM001",
    email: "admin@gmu.edu",
    password: "admin123",
    role: "admin",
    name: "Robert Williams",
    designation: "Super Admin",
    department: "Administration",
    avatar: "https://ui-avatars.com/api/?name=Robert+Williams&background=6366f1&color=fff",
    phone: "+1 (555) 345-6789",
    address: "78 Admin Tower, University Administration Building",
    joinDate: "2015-06-01",
    permissions: ["students", "faculty", "departments", "courses", "timetable", "announcements", "events", "accounts", "reports"],
  },
];

export const MOCK_DEPARTMENTS = [
  { id: "dept1", name: "Computer Science", code: "CS", head: "Dr. Sarah Chen", facultyCount: 12, studentCount: 450 },
  { id: "dept2", name: "Electrical Engineering", code: "EE", head: "Prof. Michael Torres", facultyCount: 10, studentCount: 380 },
  { id: "dept3", name: "Mechanical Engineering", code: "ME", head: "Dr. Emily Watson", facultyCount: 9, studentCount: 320 },
  { id: "dept4", name: "Business Administration", code: "BA", head: "Prof. David Kim", facultyCount: 8, studentCount: 290 },
  { id: "dept5", name: "Mathematics", code: "MA", head: "Dr. Lisa Anderson", facultyCount: 7, studentCount: 210 },
];

export const MOCK_COURSES = [
  { id: "c1", code: "CS301", name: "Data Structures & Algorithms", department: "Computer Science", faculty: "Dr. Sarah Chen", credits: 4, semester: 5, studentCount: 60 },
  { id: "c2", code: "CS302", name: "Database Management Systems", department: "Computer Science", faculty: "Prof. Michael Torres", credits: 3, semester: 5, studentCount: 55 },
  { id: "c3", code: "CS303", name: "Operating Systems", department: "Computer Science", faculty: "Dr. Emily Watson", credits: 4, semester: 5, studentCount: 58 },
  { id: "c4", code: "CS304", name: "Computer Networks", department: "Computer Science", faculty: "Prof. David Kim", credits: 3, semester: 5, studentCount: 62 },
  { id: "c5", code: "EE201", name: "Circuit Analysis", department: "Electrical Engineering", faculty: "Prof. Michael Torres", credits: 4, semester: 3, studentCount: 45 },
  { id: "c6", code: "MA101", name: "Calculus I", department: "Mathematics", faculty: "Dr. Lisa Anderson", credits: 4, semester: 1, studentCount: 70 },
];

export const MOCK_STUDENTS = [
  {
    id: "STU001",
    usn: "GMU21CS001",
    name: "Alice Johnson",
    email: "alice.johnson@gmu.edu",
    department: "Computer Science",
    semester: 5,
    phone: "+1 (555) 123-4567",
    address: "123 University Avenue, Campus Residence Hall A",
    enrollmentDate: "2021-08-15",
    cgpa: "3.85",
    attendance: "87.5",
    status: "Active",
    avatar: "https://ui-avatars.com/api/?name=Alice+Johnson&background=3b82f6&color=fff",
  },
  {
    id: "STU002",
    usn: "GMU21CS002",
    name: "Bob Smith",
    email: "bob.smith@gmu.edu",
    department: "Computer Science",
    semester: 5,
    phone: "+1 (555) 123-4568",
    address: "124 University Avenue, Campus Residence Hall A",
    enrollmentDate: "2021-08-15",
    cgpa: "3.62",
    attendance: "91.2",
    status: "Active",
    avatar: "https://ui-avatars.com/api/?name=Bob+Smith&background=10b981&color=fff",
  },
  {
    id: "STU003",
    usn: "GMU21CS003",
    name: "Carol Davis",
    email: "carol.davis@gmu.edu",
    department: "Computer Science",
    semester: 5,
    phone: "+1 (555) 123-4569",
    address: "125 University Avenue, Campus Residence Hall B",
    enrollmentDate: "2021-08-15",
    cgpa: "3.91",
    attendance: "94.8",
    status: "Active",
    avatar: "https://ui-avatars.com/api/?name=Carol+Davis&background=6366f1&color=fff",
  },
  {
    id: "STU004",
    usn: "GMU21EE001",
    name: "David Wilson",
    email: "david.wilson@gmu.edu",
    department: "Electrical Engineering",
    semester: 3,
    phone: "+1 (555) 123-4570",
    address: "201 Engineering Block, Room 305",
    enrollmentDate: "2021-08-15",
    cgpa: "3.48",
    attendance: "79.3",
    status: "Active",
    avatar: "https://ui-avatars.com/api/?name=David+Wilson&background=f59e0b&color=fff",
  },
  {
    id: "STU005",
    usn: "GMU21ME001",
    name: "Eva Martinez",
    email: "eva.martinez@gmu.edu",
    department: "Mechanical Engineering",
    semester: 5,
    phone: "+1 (555) 123-4571",
    address: "202 Engineering Block, Room 410",
    enrollmentDate: "2021-08-15",
    cgpa: "3.75",
    attendance: "88.1",
    status: "Active",
    avatar: "https://ui-avatars.com/api/?name=Eva+Martinez&background=ec4899&color=fff",
  },
];

export const MOCK_FACULTY = [
  {
    id: "FAC001",
    employeeId: "EMP-2018-0042",
    name: "Dr. Sarah Chen",
    email: "dr.sarah.chen@gmu.edu",
    department: "Computer Science",
    designation: "Associate Professor",
    phone: "+1 (555) 234-5678",
    address: "45 Faculty Lane, Academic Block C",
    joinDate: "2018-01-10",
    totalCourses: 4,
    totalStudents: 120,
    avatar: "https://ui-avatars.com/api/?name=Sarah+Chen&background=10b981&color=fff",
  },
  {
    id: "FAC002",
    employeeId: "EMP-2019-0015",
    name: "Prof. Michael Torres",
    email: "m.torres@gmu.edu",
    department: "Electrical Engineering",
    designation: "Professor",
    phone: "+1 (555) 234-5679",
    address: "46 Faculty Lane, Academic Block C",
    joinDate: "2019-08-20",
    totalCourses: 3,
    totalStudents: 95,
    avatar: "https://ui-avatars.com/api/?name=Michael+Torres&background=f59e0b&color=fff",
  },
  {
    id: "FAC003",
    employeeId: "EMP-2020-0033",
    name: "Dr. Emily Watson",
    email: "e.watson@gmu.edu",
    department: "Mechanical Engineering",
    designation: "Assistant Professor",
    phone: "+1 (555) 234-5680",
    address: "47 Faculty Lane, Academic Block D",
    joinDate: "2020-06-15",
    totalCourses: 5,
    totalStudents: 110,
    avatar: "https://ui-avatars.com/api/?name=Emily+Watson&background=ec4899&color=fff",
  },
];

export const MOCK_ENROLLMENTS = [
  { studentId: "STU001", courseId: "c1", grade: "A", marks: 88 },
  { studentId: "STU001", courseId: "c2", grade: "B+", marks: 76 },
  { studentId: "STU001", courseId: "c3", grade: "A-", marks: 82 },
  { studentId: "STU001", courseId: "c4", grade: "B", marks: 72 },
  { studentId: "STU002", courseId: "c1", grade: "B", marks: 74 },
  { studentId: "STU002", courseId: "c2", grade: "A-", marks: 81 },
  { studentId: "STU002", courseId: "c3", grade: "B+", marks: 78 },
  { studentId: "STU003", courseId: "c1", grade: "A", marks: 92 },
  { studentId: "STU003", courseId: "c2", grade: "A", marks: 89 },
  { studentId: "STU003", courseId: "c3", grade: "A-", marks: 85 },
  { studentId: "STU004", courseId: "c5", grade: "B+", marks: 77 },
  { studentId: "STU005", courseId: "c1", grade: "A-", marks: 84 },
];

export const MOCK_TIMETABLE = [
  { day: "Monday", time: "09:00 - 10:30", subject: "Data Structures & Algorithms", faculty: "Dr. Sarah Chen", classroom: "CS-101", courseCode: "CS301" },
  { day: "Monday", time: "11:00 - 12:30", subject: "Database Management Systems", faculty: "Prof. Michael Torres", classroom: "CS-102", courseCode: "CS302" },
  { day: "Tuesday", time: "09:00 - 10:30", subject: "Operating Systems", faculty: "Dr. Emily Watson", classroom: "CS-201", courseCode: "CS303" },
  { day: "Tuesday", time: "14:00 - 15:30", subject: "Computer Networks", faculty: "Prof. David Kim", classroom: "CS-103", courseCode: "CS304" },
  { day: "Wednesday", time: "10:00 - 11:30", subject: "Data Structures & Algorithms", faculty: "Dr. Sarah Chen", classroom: "CS-101", courseCode: "CS301" },
  { day: "Wednesday", time: "13:00 - 14:30", subject: "Database Management Systems", faculty: "Prof. Michael Torres", classroom: "CS-102", courseCode: "CS302" },
  { day: "Thursday", time: "09:00 - 10:30", subject: "Operating Systems", faculty: "Dr. Emily Watson", classroom: "CS-201", courseCode: "CS303" },
  { day: "Thursday", time: "11:00 - 12:30", subject: "Computer Networks", faculty: "Prof. David Kim", classroom: "CS-103", courseCode: "CS304" },
  { day: "Friday", time: "10:00 - 11:30", subject: "Data Structures & Algorithms Lab", faculty: "Dr. Sarah Chen", classroom: "CS-LAB1", courseCode: "CS301L" },
  { day: "Friday", time: "14:00 - 15:30", subject: "Database Lab", faculty: "Prof. Michael Torres", classroom: "CS-LAB2", courseCode: "CS302L" },
];

export const MOCK_ATTENDANCE = [
  { courseId: "c1", courseName: "Data Structures & Algorithms", percentage: 87.5, totalClasses: 40, attended: 35 },
  { courseId: "c2", courseName: "Database Management Systems", percentage: 91.2, totalClasses: 35, attended: 32 },
  { courseId: "c3", courseName: "Operating Systems", percentage: 82.1, totalClasses: 38, attended: 31 },
  { courseId: "c4", courseName: "Computer Networks", percentage: 67.5, totalClasses: 40, attended: 27 },
];

export const MOCK_ASSIGNMENTS = [
  { id: "a1", title: "Binary Search Tree Implementation", course: "Data Structures & Algorithms", courseCode: "CS301", dueDate: addDays(-5), status: "pending", type: "coding" },
  { id: "a2", title: "SQL Query Optimization", course: "Database Management Systems", courseCode: "CS302", dueDate: addDays(-12), status: "submitted", type: "written" },
  { id: "a3", title: "Process Scheduling Simulation", course: "Operating Systems", courseCode: "CS303", dueDate: addDays(5), status: "pending", type: "coding" },
  { id: "a4", title: "Network Topology Design", course: "Computer Networks", courseCode: "CS304", dueDate: addDays(-20), status: "submitted", type: "project" },
];

export const MOCK_EXAMINATIONS = [
  { id: "e1", course: "Data Structures & Algorithms", courseCode: "CS301", date: addDays(14), time: "09:00 AM", duration: "3 hours", venue: "Exam Hall A", type: "Midterm" },
  { id: "e2", course: "Database Management Systems", courseCode: "CS302", date: addDays(16), time: "02:00 PM", duration: "2 hours", venue: "Exam Hall B", type: "Midterm" },
  { id: "e3", course: "Operating Systems", courseCode: "CS303", date: addDays(18), time: "10:00 AM", duration: "3 hours", venue: "Exam Hall A", type: "Midterm" },
  { id: "e4", course: "Computer Networks", courseCode: "CS304", date: addDays(20), time: "11:00 AM", duration: "2 hours", venue: "Exam Hall C", type: "Midterm" },
];

export const MOCK_RESULTS = [
  { course: "Data Structures & Algorithms", courseCode: "CS301", marks: 88, grade: "A", credits: 4, semester: 5 },
  { course: "Database Management Systems", courseCode: "CS302", marks: 76, grade: "B+", credits: 3, semester: 5 },
  { course: "Operating Systems", courseCode: "CS303", marks: 82, grade: "A-", credits: 4, semester: 5 },
  { course: "Computer Networks", courseCode: "CS304", marks: 72, grade: "B", credits: 3, semester: 5 },
];

export const MOCK_ANNOUNCEMENTS = [
  { id: "ann1", title: "Midterm Examination Schedule Released", content: "The midterm examination schedule for all courses has been published. Please check the Examinations section.", date: addDays(-2), type: "university", priority: "high" },
  { id: "ann2", title: "Library Extended Hours", content: "Central library will remain open until 10 PM during examination week.", date: addDays(-4), type: "department", priority: "medium" },
  { id: "ann3", title: "Course Registration Opens", content: "Course registration for the next semester opens next week.", date: addDays(-7), type: "university", priority: "high" },
  { id: "ann4", title: "Guest Lecture: AI in Modern Education", content: "Join us for a guest lecture by Dr. James Miller later this week at 4 PM in Auditorium A.", date: addDays(-10), type: "department", priority: "low" },
];

export const MOCK_EVENTS = [
  { id: "ev1", title: `Annual Tech Fest ${currentYear}`, date: addDays(20), venue: "Main Auditorium", description: "Inter-college technical festival with coding competitions, workshops, and exhibitions." },
  { id: "ev2", title: "Career Fair", date: addDays(30), venue: "Student Center", description: "Meet recruiters from top tech companies and explore internship opportunities." },
  { id: "ev3", title: "Cultural Night", date: addDays(45), venue: "Open Air Theater", description: "Annual cultural celebration with music, dance, and drama performances." },
];

export const MOCK_CAMPUS_RESOURCES = [
  { title: "Digital Library", description: "Access to 50,000+ e-books and academic journals.", link: "https://library.gmu.edu" },
  { title: "Student Portal Guide", description: "Comprehensive guide to using the student portal.", link: "https://help.gmu.edu/student-portal" },
  { title: "IT Help Desk", description: "Technical support for campus systems and networks.", link: "https://it.gmu.edu/helpdesk" },
  { title: "Career Services", description: "Resume building, interview prep, and job placement assistance.", link: "https://career.gmu.edu" },
];

export const MOCK_ADMIN_ROLES = [
  { id: "role1", name: "Super Admin", description: "Full system access including user management and system configuration", permissions: ["students", "faculty", "departments", "courses", "timetable", "announcements", "events", "accounts", "reports", "settings"] },
  { id: "role2", name: "Department Admin", description: "Manage department-specific data including students, faculty, and courses", permissions: ["students", "faculty", "courses", "announcements"] },
  { id: "role3", name: "Academic Admin", description: "Manage academic operations including timetable, examinations, and results", permissions: ["timetable", "courses", "announcements", "reports"] },
];

// Configuration
export const ATTENDANCE_WARNING_THRESHOLD = 75;
export const MOCK_ACADEMIC_YEAR = academicYear;

export const MOCK_ADMIN_ACCOUNTS = [
  { id: "adm1", name: "Robert Williams", email: "admin@gmu.edu", role: "Super Admin", status: "Active", lastLogin: formatAuthDate(-1, 9, 30) },
  { id: "adm2", name: "Jennifer Lopez", email: "jlopez@gmu.edu", role: "Department Admin", status: "Active", lastLogin: formatAuthDate(-2, 14, 15) },
  { id: "adm3", name: "Marcus Johnson", email: "mjohnson@gmu.edu", role: "Academic Admin", status: "Active", lastLogin: formatAuthDate(-3, 11, 45) },
];
