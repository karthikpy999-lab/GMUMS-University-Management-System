package com.gmu.university.service;

import com.gmu.university.entity.Assignment;
import com.gmu.university.entity.AttendanceRecord;
import com.gmu.university.entity.Course;
import com.gmu.university.entity.Department;
import com.gmu.university.entity.Enrollment;
import com.gmu.university.entity.Examination;
import com.gmu.university.entity.Faculty;
import com.gmu.university.entity.Feedback;
import com.gmu.university.entity.Result;
import com.gmu.university.entity.Student;
import com.gmu.university.entity.Submission;
import com.gmu.university.entity.TimetableEntry;
import com.gmu.university.entity.User;
import com.gmu.university.exception.BadRequestException;
import com.gmu.university.exception.ForbiddenException;
import com.gmu.university.exception.ResourceNotFoundException;
import com.gmu.university.repository.AssignmentRepository;
import com.gmu.university.repository.AttendanceRecordRepository;
import com.gmu.university.repository.CourseRepository;
import com.gmu.university.repository.DepartmentRepository;
import com.gmu.university.repository.EnrollmentRepository;
import com.gmu.university.repository.ExaminationRepository;
import com.gmu.university.repository.FacultyRepository;
import com.gmu.university.repository.FeedbackRepository;
import com.gmu.university.repository.ResultRepository;
import com.gmu.university.repository.StudentRepository;
import com.gmu.university.repository.SubmissionRepository;
import com.gmu.university.repository.TimetableEntryRepository;
import com.gmu.university.repository.UserRepository;
import com.gmu.university.security.Role;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    @Value("${gmu.attendance.warning-threshold:75}")
    private double attendanceWarningThreshold;

    @Value("${gmu.analytics.live-refresh-seconds:30}")
    private int liveRefreshSeconds;

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final DepartmentRepository departmentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AttendanceRecordRepository attendanceRecordRepository;
    private final TimetableEntryRepository timetableEntryRepository;
    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;
    private final ExaminationRepository examinationRepository;
    private final ResultRepository resultRepository;
    private final FeedbackRepository feedbackRepository;

    public AnalyticsService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            DepartmentRepository departmentRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            AttendanceRecordRepository attendanceRecordRepository,
            TimetableEntryRepository timetableEntryRepository,
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository,
            ExaminationRepository examinationRepository,
            ResultRepository resultRepository,
            FeedbackRepository feedbackRepository) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.departmentRepository = departmentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceRecordRepository = attendanceRecordRepository;
        this.timetableEntryRepository = timetableEntryRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.examinationRepository = examinationRepository;
        this.resultRepository = resultRepository;
        this.feedbackRepository = feedbackRepository;
    }

    public Map<String, Object> studentAnalytics(String email, Long requestedStudentId) {
        User user = requireUser(email);
        Student student = resolveStudent(user, requestedStudentId);
        Map<String, Object> result = meta("student");
        result.put("student", studentMap(student));

        Map<Long, Course> courseMap = courseMap();
        List<Enrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
        Set<Long> enrolledCourseIds = enrollments.stream()
                .map(enrollment -> enrollment.getCourse().getId())
                .collect(Collectors.toSet());
        List<AttendanceRecord> attendanceRecords = attendanceRecordRepository.findAll().stream()
                .filter(record -> record.getStudent().getId().equals(student.getId()))
                .toList();
        List<Map<String, Object>> attendanceByCourse = attendanceByCourse(attendanceRecords, courseMap);

        result.put("enrolledCourses", enrolledCourseIds.size());
        result.put("attendance", attendanceSummary(attendanceRecords));
        result.put("attendanceByCourse", attendanceByCourse);
        result.put("lowAttendanceCourses", lowAttendanceCourses(attendanceByCourse));

        List<Result> results = resultRepository.findByStudentId(student.getId());
        result.put("gradeDistribution", gradeDistribution(results));
        result.put("averagePercentage", averagePercentage(results));

        List<Assignment> assignments = assignmentRepository.findAll().stream()
                .filter(assignment -> enrolledCourseIds.contains(assignment.getCourse().getId()))
                .toList();
        result.put("assignmentCompletion", assignmentCompletion(assignments, submissionRepository.findByStudentId(student.getId())));

        LocalDate today = LocalDate.now();
        result.put("upcomingExams", examinationRepository.findAll().stream()
                .filter(exam -> enrolledCourseIds.contains(exam.getCourse().getId()))
                .filter(exam -> !exam.getExamDate().isBefore(today))
                .sorted(Comparator.comparing(Examination::getExamDate))
                .limit(5)
                .map(this::examMap)
                .toList());
        result.put("todayClasses", todayClasses(enrolledCourseIds, student.getSemester(), null));
        result.put("feedbackSubmitted", feedbackRepository.findBySubmitterUserIdOrderByCreatedAtDesc(user.getId()).size());
        return result;
    }

    public Map<String, Object> facultyAnalytics(String email, Long requestedFacultyId) {
        User user = requireUser(email);
        Faculty faculty = resolveFaculty(user, requestedFacultyId);
        Map<String, Object> result = meta("faculty");
        result.put("faculty", facultyMap(faculty));

        Map<Long, Course> courseMap = courseMap();
        Set<Long> courseIds = courseRepository.findByFacultyId(faculty.getId()).stream()
                .map(Course::getId)
                .collect(Collectors.toSet());
        timetableEntryRepository.findByFacultyIdOrderByDayOfWeekAscStartTimeAsc(faculty.getId())
                .forEach(entry -> courseIds.add(entry.getCourse().getId()));

        Set<Long> studentIds = enrollmentRepository.findAll().stream()
                .filter(enrollment -> courseIds.contains(enrollment.getCourse().getId()))
                .map(enrollment -> enrollment.getStudent().getId())
                .collect(Collectors.toSet());

        List<AttendanceRecord> attendanceRecords = attendanceRecordRepository.findAll().stream()
                .filter(record -> courseIds.contains(record.getCourse().getId()))
                .toList();
        List<Map<String, Object>> attendanceByCourse = attendanceByCourse(attendanceRecords, courseMap);

        result.put("courses", courseIds.size());
        result.put("students", studentIds.size());
        result.put("attendance", attendanceSummary(attendanceRecords));
        result.put("attendanceByCourse", attendanceByCourse);
        result.put("lowAttendanceStudents", lowAttendanceStudents(attendanceRecords));

        List<Assignment> assignments = assignmentRepository.findByCreatedByIdOrderByDueDateAsc(faculty.getId());
        Set<Long> assignmentIds = assignments.stream().map(Assignment::getId).collect(Collectors.toSet());
        List<Submission> submissions = submissionRepository.findAll().stream()
                .filter(submission -> assignmentIds.contains(submission.getAssignment().getId()))
                .toList();
        result.put("assignments", assignments.size());
        result.put("pendingSubmissions", submissions.stream()
                .filter(submission -> !"GRADED".equalsIgnoreCase(submission.getStatus()))
                .count());
        result.put("todayClasses", todayClasses(courseIds, null, faculty.getId()));
        result.put("feedbackSummary", feedbackSummary());
        return result;
    }

    public Map<String, Object> adminAnalytics() {
        Map<String, Object> result = meta("admin");
        List<User> users = userRepository.findAll();
        List<Student> students = studentRepository.findAll();
        List<Faculty> faculty = facultyRepository.findAll();
        List<Department> departments = departmentRepository.findAll();
        List<Course> courses = courseRepository.findAll();
        List<Enrollment> enrollments = enrollmentRepository.findAll();
        List<AttendanceRecord> attendanceRecords = attendanceRecordRepository.findAll();
        Map<Long, Course> courseMap = courseMap();

        result.put("users", users.size());
        result.put("students", students.size());
        result.put("faculty", faculty.size());
        result.put("departments", departments.size());
        result.put("courses", courses.size());
        result.put("enrollments", enrollments.size());
        result.put("activeStudents", students.stream().filter(item -> "ACTIVE".equalsIgnoreCase(item.getStatus())).count());
        result.put("attendance", attendanceSummary(attendanceRecords));
        result.put("attendanceByDepartment", attendanceByDepartment(attendanceRecords, courseMap));
        result.put("enrollmentByDepartment", enrollmentByDepartment(departments, courses, enrollments, faculty, students));
        result.put("gradeDistribution", gradeDistribution(resultRepository.findAll()));
        result.put("feedbackSummary", feedbackSummary());
        result.put("academicYear", timetableEntryRepository.findAll().stream()
                .map(TimetableEntry::getAcademicYear)
                .filter(value -> value != null && !value.isBlank())
                .findFirst()
                .orElse("Not configured"));
        return result;
    }

    private Student resolveStudent(User user, Long requestedStudentId) {
        if (user.getRole() == Role.STUDENT) {
            Student own = studentRepository.findByEmailIgnoreCase(user.getEmail())
                    .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
            if (requestedStudentId != null && !own.getId().equals(requestedStudentId)) {
                throw new ForbiddenException("Students can only view their own analytics");
            }
            return own;
        }
        if (requestedStudentId == null) {
            throw new BadRequestException("Student id is required");
        }
        return requireStudent(requestedStudentId);
    }

    private Faculty resolveFaculty(User user, Long requestedFacultyId) {
        if (user.getRole() == Role.FACULTY) {
            Faculty own = facultyRepository.findByEmailIgnoreCase(user.getEmail())
                    .orElseThrow(() -> new ResourceNotFoundException("Faculty profile not found"));
            if (requestedFacultyId != null && !own.getId().equals(requestedFacultyId)) {
                throw new ForbiddenException("Faculty can only view their own analytics");
            }
            return own;
        }
        if (requestedFacultyId == null) {
            throw new BadRequestException("Faculty id is required");
        }
        return requireFaculty(requestedFacultyId);
    }

    private User requireUser(String email) {
        return userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("No account found for " + email));
    }

    private Student requireStudent(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
    }

    private Faculty requireFaculty(Long id) {
        return facultyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
    }

    private Map<Long, Course> courseMap() {
        return courseRepository.findAll().stream().collect(Collectors.toMap(Course::getId, course -> course));
    }

    private Map<String, Object> meta(String role) {
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("role", role);
        meta.put("attendanceThreshold", attendanceWarningThreshold);
        meta.put("liveRefreshSeconds", liveRefreshSeconds);
        meta.put("generatedAt", LocalDateTime.now());
        return meta;
    }

    private Map<String, Object> attendanceSummary(List<AttendanceRecord> records) {
        long present = records.stream().filter(this::isPresent).count();
        long absent = records.stream().filter(record -> !isPresent(record)).count();
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalClasses", records.size());
        summary.put("attended", present);
        summary.put("absent", absent);
        summary.put("percentage", percentage(present, records.size()));
        return summary;
    }

    private List<Map<String, Object>> attendanceByCourse(List<AttendanceRecord> records, Map<Long, Course> courseMap) {
        Map<Long, List<AttendanceRecord>> grouped = records.stream()
                .collect(Collectors.groupingBy(record -> record.getCourse().getId()));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Map.Entry<Long, List<AttendanceRecord>> entry : grouped.entrySet()) {
            Course course = courseMap.get(entry.getKey());
            long attended = entry.getValue().stream().filter(this::isPresent).count();
            double value = percentage(attended, entry.getValue().size());
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("courseId", entry.getKey());
            row.put("label", course == null ? "Course " + entry.getKey() : course.getCode());
            row.put("courseCode", course == null ? null : course.getCode());
            row.put("courseName", course == null ? "Unknown course" : course.getName());
            row.put("totalClasses", entry.getValue().size());
            row.put("attended", attended);
            row.put("percentage", value);
            row.put("atRisk", value < attendanceWarningThreshold);
            rows.add(row);
        }
        rows.sort(Comparator.comparing(row -> String.valueOf(row.get("label"))));
        return rows;
    }

    private List<Map<String, Object>> lowAttendanceCourses(List<Map<String, Object>> rows) {
        return rows.stream().filter(row -> Boolean.TRUE.equals(row.get("atRisk"))).toList();
    }

    private List<Map<String, Object>> lowAttendanceStudents(List<AttendanceRecord> records) {
        Map<Long, List<AttendanceRecord>> grouped = records.stream()
                .collect(Collectors.groupingBy(record -> record.getStudent().getId()));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Map.Entry<Long, List<AttendanceRecord>> entry : grouped.entrySet()) {
            long attended = entry.getValue().stream().filter(this::isPresent).count();
            double value = percentage(attended, entry.getValue().size());
            if (value >= attendanceWarningThreshold) continue;
            Student student = entry.getValue().get(0).getStudent();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("studentId", entry.getKey());
            row.put("name", student.getFirstName() + " " + student.getLastName());
            row.put("usn", student.getUsn());
            row.put("totalClasses", entry.getValue().size());
            row.put("attended", attended);
            row.put("percentage", value);
            rows.add(row);
        }
        rows.sort(Comparator.comparing(row -> (Double) row.get("percentage")));
        return rows;
    }

    private List<Map<String, Object>> attendanceByDepartment(List<AttendanceRecord> records, Map<Long, Course> courseMap) {
        Map<Long, List<AttendanceRecord>> grouped = new LinkedHashMap<>();
        for (AttendanceRecord record : records) {
            Course course = courseMap.get(record.getCourse().getId());
            if (course == null || course.getDepartment() == null) continue;
            grouped.computeIfAbsent(course.getDepartment().getId(), key -> new ArrayList<>()).add(record);
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Map.Entry<Long, List<AttendanceRecord>> entry : grouped.entrySet()) {
            Department department = entry.getValue().get(0).getCourse().getDepartment();
            long attended = entry.getValue().stream().filter(this::isPresent).count();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("departmentId", entry.getKey());
            row.put("label", department.getName());
            row.put("percentage", percentage(attended, entry.getValue().size()));
            row.put("totalClasses", entry.getValue().size());
            rows.add(row);
        }
        rows.sort(Comparator.comparing(row -> String.valueOf(row.get("label"))));
        return rows;
    }

    private List<Map<String, Object>> enrollmentByDepartment(
            List<Department> departments,
            List<Course> courses,
            List<Enrollment> enrollments,
            List<Faculty> faculty,
            List<Student> students) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Department department : departments) {
            Set<Long> courseIds = courses.stream()
                    .filter(course -> course.getDepartment() != null && course.getDepartment().getId().equals(department.getId()))
                    .map(Course::getId)
                    .collect(Collectors.toSet());
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("departmentId", department.getId());
            row.put("label", department.getName());
            row.put("students", students.stream()
                    .filter(student -> student.getDepartment() != null && student.getDepartment().getId().equals(department.getId()))
                    .count());
            row.put("faculty", faculty.stream()
                    .filter(item -> item.getDepartment() != null && item.getDepartment().getId().equals(department.getId()))
                    .count());
            row.put("courses", courseIds.size());
            row.put("enrollments", enrollments.stream()
                    .filter(enrollment -> courseIds.contains(enrollment.getCourse().getId()))
                    .count());
            rows.add(row);
        }
        return rows;
    }

    private Map<String, Object> gradeDistribution(List<Result> results) {
        Map<String, Long> grades = new LinkedHashMap<>();
        for (Result result : results) {
            String grade = result.getGrade() == null || result.getGrade().isBlank() ? "UNGRADED" : result.getGrade().toUpperCase(Locale.ROOT);
            grades.merge(grade, 1L, Long::sum);
        }
        return new LinkedHashMap<>(grades);
    }

    private double averagePercentage(List<Result> results) {
        if (results.isEmpty()) return 0;
        double total = results.stream().mapToDouble(Result::getPercentage).sum();
        return round(total / results.size());
    }

    private Map<String, Object> assignmentCompletion(List<Assignment> assignments, List<Submission> submissions) {
        Set<Long> submittedAssignmentIds = submissions.stream()
                .map(submission -> submission.getAssignment().getId())
                .collect(Collectors.toSet());
        long submitted = assignments.stream()
                .filter(assignment -> submittedAssignmentIds.contains(assignment.getId()))
                .count();
        Map<String, Object> completion = new LinkedHashMap<>();
        completion.put("total", assignments.size());
        completion.put("submitted", submitted);
        completion.put("percentage", percentage(submitted, assignments.size()));
        return completion;
    }

    private List<Map<String, Object>> todayClasses(Set<Long> courseIds, Integer semester, Long facultyId) {
        String today = LocalDate.now().getDayOfWeek().name();
        return timetableEntryRepository.findAll().stream()
                .filter(entry -> today.equalsIgnoreCase(entry.getDayOfWeek()))
                .filter(entry -> semester == null || entry.getSemester() == semester)
                .filter(entry -> facultyId == null || entry.getFaculty() != null && entry.getFaculty().getId().equals(facultyId))
                .filter(entry -> courseIds.contains(entry.getCourse().getId()))
                .sorted(Comparator.comparing(TimetableEntry::getStartTime))
                .map(this::timetableMap)
                .toList();
    }

    private Map<String, Object> feedbackSummary() {
        List<Feedback> feedback = feedbackRepository.findAll();
        Map<String, Long> byCategory = new LinkedHashMap<>();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        long open = 0;
        double ratingTotal = 0;
        for (Feedback item : feedback) {
            byCategory.merge(item.getCategory(), 1L, Long::sum);
            byStatus.merge(item.getStatus(), 1L, Long::sum);
            if ("OPEN".equalsIgnoreCase(item.getStatus())) open++;
            ratingTotal += item.getRating();
        }
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("total", feedback.size());
        summary.put("open", open);
        summary.put("averageRating", feedback.isEmpty() ? 0 : round(ratingTotal / feedback.size()));
        summary.put("byCategory", byCategory);
        summary.put("byStatus", byStatus);
        return summary;
    }

    private Map<String, Object> studentMap(Student student) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", student.getId());
        map.put("name", student.getFirstName() + " " + student.getLastName());
        map.put("usn", student.getUsn());
        map.put("semester", student.getSemester());
        map.put("email", student.getEmail());
        return map;
    }

    private Map<String, Object> facultyMap(Faculty faculty) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", faculty.getId());
        map.put("name", faculty.getFirstName() + " " + faculty.getLastName());
        map.put("employeeId", faculty.getEmployeeId());
        map.put("designation", faculty.getDesignation());
        map.put("email", faculty.getEmail());
        return map;
    }

    private Map<String, Object> examMap(Examination exam) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", exam.getId());
        map.put("title", exam.getTitle());
        map.put("date", exam.getExamDate());
        map.put("courseName", exam.getCourse().getName());
        map.put("courseCode", exam.getCourse().getCode());
        return map;
    }

    private Map<String, Object> timetableMap(TimetableEntry entry) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entry.getId());
        map.put("courseName", entry.getCourse().getName());
        map.put("courseCode", entry.getCourse().getCode());
        map.put("faculty", entry.getFaculty() == null ? null : entry.getFaculty().getFirstName() + " " + entry.getFaculty().getLastName());
        map.put("day", entry.getDayOfWeek());
        map.put("startTime", entry.getStartTime());
        map.put("endTime", entry.getEndTime());
        map.put("room", entry.getRoom());
        return map;
    }

    private boolean isPresent(AttendanceRecord record) {
        return "PRESENT".equalsIgnoreCase(String.valueOf(record.getStatus()).trim());
    }

    private double percentage(long part, long total) {
        return total == 0 ? 0 : round(part * 100.0 / total);
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
