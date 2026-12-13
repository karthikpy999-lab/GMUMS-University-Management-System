package com.gmu.university.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gmu.university.dto.CampusDtos;
import com.gmu.university.entity.Announcement;
import com.gmu.university.entity.Assignment;
import com.gmu.university.entity.AttendanceRecord;
import com.gmu.university.entity.Course;
import com.gmu.university.entity.Event;
import com.gmu.university.entity.Examination;
import com.gmu.university.entity.Faculty;
import com.gmu.university.entity.Notification;
import com.gmu.university.entity.Result;
import com.gmu.university.entity.Student;
import com.gmu.university.entity.Submission;
import com.gmu.university.entity.TimetableEntry;
import com.gmu.university.entity.User;
import com.gmu.university.exception.BadRequestException;
import com.gmu.university.exception.ConflictException;
import com.gmu.university.exception.ForbiddenException;
import com.gmu.university.exception.ResourceNotFoundException;
import com.gmu.university.repository.AnnouncementRepository;
import com.gmu.university.repository.AssignmentRepository;
import com.gmu.university.repository.AttendanceRecordRepository;
import com.gmu.university.repository.CourseRepository;
import com.gmu.university.repository.EnrollmentRepository;
import com.gmu.university.repository.EventRepository;
import com.gmu.university.repository.ExaminationRepository;
import com.gmu.university.repository.FacultyRepository;
import com.gmu.university.repository.NotificationRepository;
import com.gmu.university.repository.ResultRepository;
import com.gmu.university.repository.StudentRepository;
import com.gmu.university.repository.SubmissionRepository;
import com.gmu.university.repository.TimetableEntryRepository;
import com.gmu.university.repository.UserRepository;
import com.gmu.university.security.Role;

@Service
@Transactional(readOnly = true)
public class CampusService {

    private static final LocalDate DEFAULT_FROM = LocalDate.of(1900, 1, 1);
    private static final LocalDate DEFAULT_TO = LocalDate.of(2100, 12, 31);
    private static final Set<String> ALLOWED_ATTENDANCE_STATUSES = Set.of("PRESENT", "ABSENT");

    private final TimetableEntryRepository timetableEntryRepository;
    private final AttendanceRecordRepository attendanceRecordRepository;
    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;
    private final ExaminationRepository examinationRepository;
    private final ResultRepository resultRepository;
    private final AnnouncementRepository announcementRepository;
    private final EventRepository eventRepository;
    private final NotificationRepository notificationRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final FacultyRepository facultyRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    public CampusService(
            TimetableEntryRepository timetableEntryRepository,
            AttendanceRecordRepository attendanceRecordRepository,
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository,
            ExaminationRepository examinationRepository,
            ResultRepository resultRepository,
            AnnouncementRepository announcementRepository,
            EventRepository eventRepository,
            NotificationRepository notificationRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            FacultyRepository facultyRepository,
            StudentRepository studentRepository,
            UserRepository userRepository) {
        this.timetableEntryRepository = timetableEntryRepository;
        this.attendanceRecordRepository = attendanceRecordRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.examinationRepository = examinationRepository;
        this.resultRepository = resultRepository;
        this.announcementRepository = announcementRepository;
        this.eventRepository = eventRepository;
        this.notificationRepository = notificationRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.facultyRepository = facultyRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
    }

    public List<Map<String, Object>> listTimetable(Integer semester, String academicYear, Long facultyId) {
        if (semester != null) {
            validateSemester(semester);
        }
        if (facultyId != null) {
            requireFaculty(facultyId);
        }
        String year = trimToNull(academicYear);
        List<TimetableEntry> entries;
        if (semester != null && year != null) {
            entries = timetableEntryRepository.findBySemesterAndAcademicYearOrderByDayOfWeekAscStartTimeAsc(semester, year);
        } else if (facultyId != null) {
            entries = timetableEntryRepository.findByFacultyIdOrderByDayOfWeekAscStartTimeAsc(facultyId);
        } else {
            entries = timetableEntryRepository.findAll();
        }
        return entries.stream()
                .filter(entry -> semester == null || entry.getSemester() == semester)
                .filter(entry -> year == null || year.equalsIgnoreCase(entry.getAcademicYear()))
                .filter(entry -> facultyId == null || entry.getFaculty() != null && entry.getFaculty().getId().equals(facultyId))
                .sorted(Comparator.comparingInt(TimetableEntry::getSemester)
                        .thenComparing(TimetableEntry::getAcademicYear)
                        .thenComparing(TimetableEntry::getDayOfWeek)
                        .thenComparing(TimetableEntry::getStartTime))
                .map(this::toTimetableMap)
                .toList();
    }

    public Map<String, Object> getTimetableEntry(Long id) {
        return toTimetableMap(findTimetableEntry(id));
    }

    @Transactional
    public Map<String, Object> createTimetableEntry(CampusDtos.TimetableEntryRequest request) {
        requireRequest(request);
        Course course = requireCourse(request.courseId());
        Faculty faculty = findFacultyIfPresent(request.facultyId());
        String dayOfWeek = requireText(request.dayOfWeek(), "Day of week");
        validateRequiredTimeRange(request.startTime(), request.endTime(), "Timetable entry");
        validateSemester(request.semester());
        String academicYear = requireText(request.academicYear(), "Academic year");

        TimetableEntry entry = new TimetableEntry();
        entry.setCourse(course);
        entry.setFaculty(faculty);
        entry.setDayOfWeek(dayOfWeek);
        entry.setStartTime(request.startTime());
        entry.setEndTime(request.endTime());
        entry.setRoom(trimToNull(request.room()));
        entry.setSemester(request.semester());
        entry.setAcademicYear(academicYear);
        entry.setSection(trimToNull(request.section()));
        return toTimetableMap(timetableEntryRepository.save(entry));
    }

    @Transactional
    public Map<String, Object> updateTimetableEntry(Long id, CampusDtos.TimetableEntryRequest request) {
        TimetableEntry entry = findTimetableEntry(id);
        requireRequest(request);
        Course course = requireCourse(request.courseId());
        Faculty faculty = findFacultyIfPresent(request.facultyId());
        String dayOfWeek = requireText(request.dayOfWeek(), "Day of week");
        validateRequiredTimeRange(request.startTime(), request.endTime(), "Timetable entry");
        validateSemester(request.semester());
        String academicYear = requireText(request.academicYear(), "Academic year");

        entry.setCourse(course);
        entry.setFaculty(faculty);
        entry.setDayOfWeek(dayOfWeek);
        entry.setStartTime(request.startTime());
        entry.setEndTime(request.endTime());
        entry.setRoom(trimToNull(request.room()));
        entry.setSemester(request.semester());
        entry.setAcademicYear(academicYear);
        entry.setSection(trimToNull(request.section()));
        return toTimetableMap(timetableEntryRepository.save(entry));
    }

    @Transactional
    public void deleteTimetableEntry(Long id) {
        timetableEntryRepository.delete(findTimetableEntry(id));
    }

    public List<Map<String, Object>> listAttendance(String email, Long studentId, Long courseId, LocalDate from, LocalDate to) {
        User user = requireUserByEmail(email);
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            if (studentId != null && !self.getId().equals(studentId)) {
                throw new ForbiddenException("You can only view your own attendance records");
            }
            studentId = self.getId();
        } else if (studentId != null) {
            requireStudent(studentId);
        }
        if (courseId != null) {
            Course course = requireCourse(courseId);
            if (user.getRole() == Role.FACULTY && !facultyOwnsCourse(requireFacultyForUser(user), course)) {
                throw new ForbiddenException("You can only view attendance for your own courses");
            }
        }
        validateDateRange(from, to);
        LocalDate lower = from == null ? DEFAULT_FROM : from;
        LocalDate upper = to == null ? DEFAULT_TO : to;
        final Long scopedStudentId = studentId;
        final Long scopedCourseId = courseId;

        List<AttendanceRecord> records;
        if (scopedStudentId != null && scopedCourseId != null) {
            records = attendanceRecordRepository.findByStudentIdAndCourseId(scopedStudentId, scopedCourseId);
        } else if (scopedCourseId != null) {
            records = attendanceRecordRepository.findByCourseIdAndAttendanceDateBetween(scopedCourseId, lower, upper);
        } else if (scopedStudentId != null) {
            records = attendanceRecordRepository.findByStudentId(scopedStudentId);
        } else {
            records = attendanceRecordRepository.findAll();
        }
        return records.stream()
                .filter(record -> scopedStudentId == null || record.getStudent().getId().equals(scopedStudentId))
                .filter(record -> scopedCourseId == null || record.getCourse().getId().equals(scopedCourseId))
                .filter(record -> !record.getAttendanceDate().isBefore(lower) && !record.getAttendanceDate().isAfter(upper))
                .filter(record -> canViewAttendance(user, record))
                .sorted(Comparator.comparing(AttendanceRecord::getAttendanceDate).thenComparing(AttendanceRecord::getId))
                .map(this::toAttendanceMap)
                .toList();
    }

    public Map<String, Object> getAttendanceRecord(String email, Long id) {
        User user = requireUserByEmail(email);
        AttendanceRecord record = findAttendanceRecord(id);
        if (!canViewAttendance(user, record)) {
            throw new ForbiddenException("You are not allowed to view this attendance record");
        }
        return toAttendanceMap(record);
    }

    @Transactional
    public Map<String, Object> createAttendanceRecord(String email, CampusDtos.AttendanceRequest request) {
        requireRequest(request);
        User user = requireUserByEmail(email);
        Student student = requireStudent(request.studentId());
        Course course = requireCourse(request.courseId());
        authorizeAttendanceWrite(user, course);
        requireEnrollment(student, course);
        LocalDate attendanceDate = requireDate(request.attendanceDate(), "Attendance date");
        validateAttendanceDate(attendanceDate);
        String status = requireAttendanceStatus(request.status());
        Faculty markedBy = resolveMarkedBy(user, request.markedBy());

        AttendanceRecord record = attendanceRecordRepository
                .findByStudentIdAndCourseIdAndAttendanceDate(student.getId(), course.getId(), attendanceDate)
                .orElseGet(AttendanceRecord::new);
        record.setStudent(student);
        record.setCourse(course);
        record.setAttendanceDate(attendanceDate);
        record.setStatus(status);
        record.setMarkedBy(markedBy);
        record.setRemarks(trimToNull(request.remarks()));
        return toAttendanceMap(attendanceRecordRepository.save(record));
    }

    @Transactional
    public Map<String, Object> updateAttendanceRecord(String email, Long id, CampusDtos.AttendanceRequest request) {
        requireRequest(request);
        User user = requireUserByEmail(email);
        AttendanceRecord record = findAttendanceRecord(id);
        if (!canViewAttendance(user, record)) {
            throw new ForbiddenException("You are not allowed to modify this attendance record");
        }
        Student student = requireStudent(request.studentId());
        Course course = requireCourse(request.courseId());
        authorizeAttendanceWrite(user, course);
        requireEnrollment(student, course);
        LocalDate attendanceDate = requireDate(request.attendanceDate(), "Attendance date");
        validateAttendanceDate(attendanceDate);
        String status = requireAttendanceStatus(request.status());
        Faculty markedBy = resolveMarkedBy(user, request.markedBy(), record.getMarkedBy());

        Optional<AttendanceRecord> duplicate = attendanceRecordRepository
                .findByStudentIdAndCourseIdAndAttendanceDate(student.getId(), course.getId(), attendanceDate);
        if (duplicate.isPresent() && !duplicate.get().getId().equals(record.getId())) {
            throw new ConflictException("Attendance already exists for this student, course and date");
        }
        record.setStudent(student);
        record.setCourse(course);
        record.setAttendanceDate(attendanceDate);
        record.setStatus(status);
        record.setMarkedBy(markedBy);
        record.setRemarks(trimToNull(request.remarks()));
        return toAttendanceMap(attendanceRecordRepository.save(record));
    }

    @Transactional
    public void deleteAttendanceRecord(String email, Long id) {
        User user = requireUserByEmail(email);
        AttendanceRecord record = findAttendanceRecord(id);
        authorizeAttendanceWrite(user, record.getCourse());
        attendanceRecordRepository.delete(record);
    }

    private void authorizeAttendanceWrite(User user, Course course) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (user.getRole() != Role.FACULTY) {
            throw new ForbiddenException("Only faculty or administrators can mark attendance");
        }
        Faculty faculty = requireFacultyForUser(user);
        if (!facultyOwnsCourse(faculty, course)) {
            throw new ForbiddenException("You can only mark attendance for your own courses");
        }
    }

    private Faculty resolveMarkedBy(User user, Long requestedMarkedBy) {
        return resolveMarkedBy(user, requestedMarkedBy, null);
    }

    private Faculty resolveMarkedBy(User user, Long requestedMarkedBy, Faculty existing) {
        if (user.getRole() == Role.FACULTY) {
            return requireFacultyForUser(user);
        }
        if (requestedMarkedBy != null) {
            return requireFaculty(requestedMarkedBy);
        }
        return existing;
    }

    private void requireEnrollment(Student student, Course course) {
        if (!enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw new BadRequestException("Student is not enrolled in this course");
        }
    }

    private boolean canViewAttendance(User user, AttendanceRecord record) {
        if (user.getRole() == Role.ADMIN) {
            return true;
        }
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            return record.getStudent() != null && self.getId().equals(record.getStudent().getId());
        }
        if (user.getRole() == Role.FACULTY) {
            Faculty faculty = requireFacultyForUser(user);
            boolean ownsCourse = record.getCourse() != null && facultyOwnsCourse(faculty, record.getCourse());
            boolean markedBySelf = record.getMarkedBy() != null
                    && faculty.getId().equals(record.getMarkedBy().getId());
            return ownsCourse || markedBySelf;
        }
        return false;
    }

    private boolean facultyOwnsCourse(Faculty faculty, Course course) {
        return course != null
                && course.getFaculty() != null
                && faculty.getId().equals(course.getFaculty().getId());
    }

    private Faculty requireFacultyForUser(User user) {
        return facultyRepository.findByEmailIgnoreCase(user.getEmail())
                .orElseThrow(() -> new ForbiddenException("No faculty profile is linked to the signed-in account"));
    }

    private Student requireStudentForUser(User user) {
        return studentRepository.findByEmailIgnoreCase(user.getEmail())
                .orElseThrow(() -> new ForbiddenException("No student profile is linked to the signed-in account"));
    }

    public List<Map<String, Object>> listAssignments(String email, Long courseId, Long createdBy) {
        User user = requireUserByEmail(email);
        if (courseId != null) {
            requireCourse(courseId);
        }
        if (createdBy != null) {
            requireFaculty(createdBy);
        }
        List<Assignment> assignments;
        if (courseId != null) {
            assignments = assignmentRepository.findByCourseIdOrderByDueDateAsc(courseId);
        } else if (createdBy != null) {
            assignments = assignmentRepository.findByCreatedByIdOrderByDueDateAsc(createdBy);
        } else {
            assignments = assignmentRepository.findAll();
        }
        return assignments.stream()
                .filter(assignment -> courseId == null || assignment.getCourse().getId().equals(courseId))
                .filter(assignment -> createdBy == null || assignment.getCreatedBy() != null && assignment.getCreatedBy().getId().equals(createdBy))
                .filter(assignment -> canViewAssignment(user, assignment))
                .sorted(Comparator.comparing(Assignment::getDueDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Assignment::getId))
                .map(this::toAssignmentMap)
                .toList();
    }

    public Map<String, Object> getAssignment(String email, Long id) {
        User user = requireUserByEmail(email);
        Assignment assignment = findAssignment(id);
        if (!canViewAssignment(user, assignment)) {
            throw new ForbiddenException("You are not allowed to view this assignment");
        }
        return toAssignmentMap(assignment);
    }

    @Transactional
    public Map<String, Object> createAssignment(String email, CampusDtos.AssignmentRequest request) {
        requireRequest(request);
        User user = requireUserByEmail(email);
        Course course = requireCourse(request.courseId());
        if (user.getRole() == Role.FACULTY) {
            authorizeAttendanceWrite(user, course);
        } else if (user.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You are not allowed to create assignments");
        }
        Faculty createdBy = user.getRole() == Role.FACULTY ? requireFacultyForUser(user) : findFacultyIfPresent(request.createdBy());
        String title = requireText(request.title(), "Title");
        LocalDateTime dueDate = requireDateTime(request.dueDate(), "Due date");
        validateTotalMarks(request.totalMarks(), "Total marks");

        Assignment assignment = new Assignment();
        assignment.setCourse(course);
        assignment.setTitle(title);
        assignment.setDescription(trimToNull(request.description()));
        assignment.setDueDate(dueDate);
        assignment.setTotalMarks(request.totalMarks());
        assignment.setCreatedBy(createdBy);
        return toAssignmentMap(assignmentRepository.save(assignment));
    }

    @Transactional
    public Map<String, Object> updateAssignment(String email, Long id, CampusDtos.AssignmentRequest request) {
        User user = requireUserByEmail(email);
        Assignment assignment = findAssignment(id);
        requireRequest(request);
        Course course = requireCourse(request.courseId());
        if (user.getRole() == Role.FACULTY) {
            authorizeAttendanceWrite(user, course);
            Faculty self = requireFacultyForUser(user);
            boolean ownsExisting = assignment.getCourse() != null && facultyOwnsCourse(self, assignment.getCourse());
            boolean createdBySelf = assignment.getCreatedBy() != null && self.getId().equals(assignment.getCreatedBy().getId());
            if (!ownsExisting && !createdBySelf) {
                throw new ForbiddenException("You can only update your own assignments");
            }
        } else if (user.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You are not allowed to update assignments");
        }
        Faculty createdBy = user.getRole() == Role.FACULTY ? requireFacultyForUser(user) : findFacultyIfPresent(request.createdBy());
        String title = requireText(request.title(), "Title");
        LocalDateTime dueDate = requireDateTime(request.dueDate(), "Due date");
        validateTotalMarks(request.totalMarks(), "Total marks");

        assignment.setCourse(course);
        assignment.setTitle(title);
        assignment.setDescription(trimToNull(request.description()));
        assignment.setDueDate(dueDate);
        assignment.setTotalMarks(request.totalMarks());
        assignment.setCreatedBy(createdBy);
        return toAssignmentMap(assignmentRepository.save(assignment));
    }

    @Transactional
    public void deleteAssignment(String email, Long id) {
        User user = requireUserByEmail(email);
        Assignment assignment = findAssignment(id);
        if (user.getRole() == Role.FACULTY) {
            Faculty self = requireFacultyForUser(user);
            boolean ownsExisting = assignment.getCourse() != null && facultyOwnsCourse(self, assignment.getCourse());
            boolean createdBySelf = assignment.getCreatedBy() != null && self.getId().equals(assignment.getCreatedBy().getId());
            if (!ownsExisting && !createdBySelf) {
                throw new ForbiddenException("You can only delete your own assignments");
            }
        } else if (user.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You are not allowed to delete assignments");
        }
        assignmentRepository.delete(assignment);
    }

    private boolean canViewAssignment(User user, Assignment assignment) {
        if (user.getRole() == Role.ADMIN) {
            return true;
        }
        if (user.getRole() == Role.FACULTY) {
            Faculty faculty = requireFacultyForUser(user);
            boolean ownsCourse = assignment.getCourse() != null && facultyOwnsCourse(faculty, assignment.getCourse());
            boolean createdBySelf = assignment.getCreatedBy() != null && faculty.getId().equals(assignment.getCreatedBy().getId());
            return ownsCourse || createdBySelf;
        }
        if (user.getRole() == Role.STUDENT) {
            Student student = requireStudentForUser(user);
            return assignment.getCourse() != null
                    && enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), assignment.getCourse().getId());
        }
        return false;
    }

    public List<Map<String, Object>> listSubmissions(String email, Long assignmentId, Long studentId) {
        User user = requireUserByEmail(email);
        if (assignmentId != null) {
            requireAssignment(assignmentId);
        }
        if (studentId != null) {
            requireStudent(studentId);
        }
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            if (studentId != null && !self.getId().equals(studentId)) {
                throw new ForbiddenException("You are not allowed to view other students' submissions");
            }
            studentId = self.getId();
        }
        List<Submission> submissions;
        if (assignmentId != null) {
            submissions = submissionRepository.findByAssignmentId(assignmentId);
        } else if (studentId != null) {
            submissions = submissionRepository.findByStudentId(studentId);
        } else {
            submissions = submissionRepository.findAll();
        }
        Faculty facultyScope = user.getRole() == Role.FACULTY ? requireFacultyForUser(user) : null;
final Long effectiveStudentId = studentId;

return submissions.stream()
        .filter(submission -> assignmentId == null || submission.getAssignment().getId().equals(assignmentId))
        .filter(submission -> effectiveStudentId == null || submission.getStudent().getId().equals(effectiveStudentId))
                .filter(submission -> canViewSubmission(user, submission))
                .filter(submission -> facultyScope == null || canFacultyManageSubmission(facultyScope, submission.getAssignment()))
                .sorted(Comparator.comparing(Submission::getSubmittedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Submission::getId))
                .map(this::toSubmissionMap)
                .toList();
    }

    public Map<String, Object> getSubmission(String email, Long id) {
        User user = requireUserByEmail(email);
        Submission submission = findSubmission(id);
        if (!canViewSubmission(user, submission)) {
            throw new ForbiddenException("You are not allowed to view this submission");
        }
        return toSubmissionMap(submission);
    }

    @Transactional
    public Map<String, Object> createSubmission(String email, CampusDtos.SubmissionRequest request) {
        requireRequest(request);
        User user = requireUserByEmail(email);
        Assignment assignment = requireAssignment(request.assignmentId());
        Student student = requireStudent(request.studentId());
        authorizeSubmissionCreate(user, assignment, student);

        String fileName = requireText(request.fileName(), "File name");
        String fileUrl = requireText(request.fileUrl(), "File URL");
        validateSubmissionMarks(user.getRole() == Role.STUDENT ? null : request.marksObtained(), assignment.getTotalMarks());
        String status = user.getRole() == Role.STUDENT ? "SUBMITTED" : normalizeStatus(request.status(), "SUBMITTED");
        if (user.getRole() == Role.STUDENT && !"SUBMITTED".equals(status)) {
            status = "SUBMITTED";
        }

        Submission submission = submissionRepository
                .findByAssignmentIdAndStudentId(assignment.getId(), student.getId())
                .orElseGet(Submission::new);
        if (submission.getId() != null && user.getRole() == Role.STUDENT && "GRADED".equals(normalizeStatus(submission.getStatus(), ""))) {
            throw new ConflictException("A graded submission cannot be replaced");
        }
        submission.setAssignment(assignment);
        submission.setStudent(student);
        submission.setSubmittedAt(LocalDateTime.now());
        submission.setFileName(fileName);
        submission.setFileUrl(fileUrl);
        if (user.getRole() != Role.STUDENT) {
            submission.setMarksObtained(request.marksObtained());
            submission.setFeedback(trimToNull(request.feedback()));
        } else if (submission.getId() == null) {
            submission.setMarksObtained(null);
            submission.setFeedback(null);
        }
        submission.setStatus(status);
        return toSubmissionMap(submissionRepository.save(submission));
    }

    @Transactional
    public Map<String, Object> updateSubmission(String email, Long id, CampusDtos.SubmissionRequest request) {
        User user = requireUserByEmail(email);
        Submission submission = findSubmission(id);
        requireRequest(request);
        Assignment assignment = requireAssignment(request.assignmentId());
        Student student = requireStudent(request.studentId());
        authorizeSubmissionManage(user, submission.getAssignment());
        authorizeSubmissionManage(user, assignment);
        requireEnrollment(student, assignment.getCourse());
        String fileName = requireText(request.fileName(), "File name");
        String fileUrl = requireText(request.fileUrl(), "File URL");
        validateSubmissionMarks(request.marksObtained(), assignment.getTotalMarks());
        String status = normalizeStatus(request.status(), "SUBMITTED");

        Optional<Submission> duplicate = submissionRepository
                .findByAssignmentIdAndStudentId(assignment.getId(), student.getId());
        if (duplicate.isPresent() && !duplicate.get().getId().equals(submission.getId())) {
            throw new ConflictException("Submission already exists for this assignment and student");
        }
        submission.setAssignment(assignment);
        submission.setStudent(student);
        if (submission.getSubmittedAt() == null) {
            submission.setSubmittedAt(LocalDateTime.now());
        }
        submission.setFileName(fileName);
        submission.setFileUrl(fileUrl);
        submission.setMarksObtained(request.marksObtained());
        submission.setStatus(status);
        submission.setFeedback(trimToNull(request.feedback()));
        return toSubmissionMap(submissionRepository.save(submission));
    }

    @Transactional
    public void deleteSubmission(String email, Long id) {
        User user = requireUserByEmail(email);
        Submission submission = findSubmission(id);
        authorizeSubmissionManage(user, submission.getAssignment());
        submissionRepository.delete(submission);
    }

    private void authorizeSubmissionCreate(User user, Assignment assignment, Student student) {
        if (user.getRole() == Role.ADMIN) {
            requireEnrollment(student, assignment.getCourse());
            return;
        }
        if (user.getRole() == Role.FACULTY) {
            authorizeSubmissionManage(user, assignment);
            requireEnrollment(student, assignment.getCourse());
            return;
        }
        if (user.getRole() != Role.STUDENT) {
            throw new ForbiddenException("You are not allowed to submit this assignment");
        }
        Student self = requireStudentForUser(user);
        if (!self.getId().equals(student.getId())) {
            throw new ForbiddenException("You can only submit your own assignment");
        }
        requireEnrollment(self, assignment.getCourse());
        if (assignment.getDueDate() != null && assignment.getDueDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Assignment deadline has passed");
        }
    }

    private void authorizeSubmissionManage(User user, Assignment assignment) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (user.getRole() != Role.FACULTY) {
            throw new ForbiddenException("You are not allowed to manage this submission");
        }
        Faculty faculty = requireFacultyForUser(user);
        if (!canFacultyManageSubmission(faculty, assignment)) {
            throw new ForbiddenException("You can only manage submissions for your own courses");
        }
    }

    private boolean canFacultyManageSubmission(Faculty faculty, Assignment assignment) {
        if (faculty == null || assignment == null) {
            return false;
        }
        Course course = assignment.getCourse();
        boolean ownsCourse = facultyOwnsCourse(faculty, course);
        boolean createdBySelf = assignment.getCreatedBy() != null && faculty.getId().equals(assignment.getCreatedBy().getId());
        return ownsCourse || createdBySelf;
    }

    private boolean canViewSubmission(User user, Submission submission) {
        if (user.getRole() == Role.ADMIN) {
            return true;
        }
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            return submission.getStudent() != null && self.getId().equals(submission.getStudent().getId());
        }
        if (user.getRole() == Role.FACULTY) {
            Faculty faculty = requireFacultyForUser(user);
            Assignment assignment = submission.getAssignment();
            Course course = assignment == null ? null : assignment.getCourse();
            boolean ownsCourse = facultyOwnsCourse(faculty, course);
            boolean createdBySelf = assignment != null && assignment.getCreatedBy() != null
                    && faculty.getId().equals(assignment.getCreatedBy().getId());
            return ownsCourse || createdBySelf;
        }
        return false;
    }

    public List<Map<String, Object>> listExaminations(Long courseId) {
        if (courseId != null) {
            requireCourse(courseId);
        }
        List<Examination> examinations = courseId == null
                ? examinationRepository.findAll()
                : examinationRepository.findByCourseIdOrderByExamDateAsc(courseId);
        return examinations.stream()
                .filter(examination -> courseId == null || examination.getCourse().getId().equals(courseId))
                .sorted(Comparator.comparing(Examination::getExamDate).thenComparing(Examination::getId))
                .map(this::toExaminationMap)
                .toList();
    }

    public Map<String, Object> getExamination(Long id) {
        return toExaminationMap(findExamination(id));
    }

    @Transactional
    public Map<String, Object> createExamination(CampusDtos.ExaminationRequest request) {
        requireRequest(request);
        Course course = requireCourse(request.courseId());
        String title = requireText(request.title(), "Title");
        String examType = requireText(request.examType(), "Exam type");
        LocalDate examDate = requireDate(request.examDate(), "Exam date");
        validateOptionalTimeRange(request.startTime(), request.endTime(), "Examination");
        validateDuration(request.durationMinutes());
        validateTotalMarks(request.totalMarks(), "Total marks");

        Examination examination = new Examination();
        examination.setCourse(course);
        examination.setTitle(title);
        examination.setExamType(examType);
        examination.setExamDate(examDate);
        examination.setStartTime(request.startTime());
        examination.setEndTime(request.endTime());
        examination.setDurationMinutes(request.durationMinutes());
        examination.setTotalMarks(request.totalMarks());
        examination.setLocation(trimToNull(request.location()));
        return toExaminationMap(examinationRepository.save(examination));
    }

    @Transactional
    public Map<String, Object> updateExamination(Long id, CampusDtos.ExaminationRequest request) {
        Examination examination = findExamination(id);
        requireRequest(request);
        Course course = requireCourse(request.courseId());
        String title = requireText(request.title(), "Title");
        String examType = requireText(request.examType(), "Exam type");
        LocalDate examDate = requireDate(request.examDate(), "Exam date");
        validateOptionalTimeRange(request.startTime(), request.endTime(), "Examination");
        validateDuration(request.durationMinutes());
        validateTotalMarks(request.totalMarks(), "Total marks");

        examination.setCourse(course);
        examination.setTitle(title);
        examination.setExamType(examType);
        examination.setExamDate(examDate);
        examination.setStartTime(request.startTime());
        examination.setEndTime(request.endTime());
        examination.setDurationMinutes(request.durationMinutes());
        examination.setTotalMarks(request.totalMarks());
        examination.setLocation(trimToNull(request.location()));
        return toExaminationMap(examinationRepository.save(examination));
    }

    @Transactional
    public void deleteExamination(Long id) {
        examinationRepository.delete(findExamination(id));
    }

    public List<Map<String, Object>> listResults(String email, Long studentId, Long courseId, Long examinationId) {
        User user = requireUserByEmail(email);
        if (studentId != null) {
            requireStudent(studentId);
        }
        if (courseId != null) {
            requireCourse(courseId);
        }
        if (examinationId != null) {
            requireExamination(examinationId);
        }
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            studentId = self.getId();
        } else if (user.getRole() == Role.FACULTY && courseId != null) {
            authorizeAttendanceWrite(user, requireCourse(courseId));
        }
        List<Result> results;
        if (examinationId != null) {
            results = resultRepository.findByExaminationId(examinationId);
        } else if (studentId != null && courseId != null) {
            results = resultRepository.findByStudentIdAndCourseId(studentId, courseId);
        } else if (studentId != null) {
            results = resultRepository.findByStudentId(studentId);
        } else if (courseId != null) {
            results = resultRepository.findByCourseId(courseId);
        } else {
            results = resultRepository.findAll();
        }
        final Long scopedStudentId = studentId;
        final Long scopedCourseId = courseId;
        final Long scopedExamId = examinationId;
        return results.stream()
                .filter(result -> scopedStudentId == null || result.getStudent().getId().equals(scopedStudentId))
                .filter(result -> scopedCourseId == null || result.getCourse().getId().equals(scopedCourseId))
                .filter(result -> scopedExamId == null || result.getExamination() != null && result.getExamination().getId().equals(scopedExamId))
                .filter(result -> canViewResult(user, result))
                .sorted(Comparator.comparing(Result::getPublishedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Result::getId))
                .map(this::toResultMap)
                .toList();
    }

    public Map<String, Object> getResult(String email, Long id) {
        User user = requireUserByEmail(email);
        Result result = findResult(id);
        if (!canViewResult(user, result)) {
            throw new ForbiddenException("You are not allowed to view this result");
        }
        return toResultMap(result);
    }

    @Transactional
    public Map<String, Object> createResult(String email, CampusDtos.ResultRequest request) {
        requireRequest(request);
        User user = requireUserByEmail(email);
        Student student = requireStudent(request.studentId());
        Course course = requireCourse(request.courseId());
        Examination examination = request.examinationId() == null ? null : requireExamination(request.examinationId());
        authorizeResultWrite(user, course);
        requireEnrollment(student, course);
        validateResultMarks(request.marksObtained(), request.totalMarks(), course);
        double percentage = calculatePercentage(request.marksObtained(), request.totalMarks());
        String status = normalizeStatus(request.status(), "PUBLISHED");

        Result result = null;
        if (examination != null) {
            result = resultRepository.findByStudentIdAndExaminationId(student.getId(), examination.getId()).orElse(null);
        } else {
            result = resultRepository.findByStudentIdAndCourseId(student.getId(), course.getId()).stream()
                    .filter(r -> r.getExamination() == null).findFirst().orElse(null);
        }
        if (result == null) {
            result = new Result();
        }
        result.setStudent(student);
        result.setCourse(course);
        result.setExamination(examination);
        result.setMarksObtained(request.marksObtained());
        result.setTotalMarks(request.totalMarks());
        result.setGrade(resolveGrade(request.grade(), percentage));
        result.setPercentage(percentage);
        result.setStatus(status);
        result.setPublishedAt("PUBLISHED".equals(status) ? LocalDateTime.now() : null);
        return toResultMap(resultRepository.save(result));
    }

    @Transactional
    public Map<String, Object> updateResult(String email, Long id, CampusDtos.ResultRequest request) {
        User user = requireUserByEmail(email);
        Result result = findResult(id);
        requireRequest(request);
        Student student = requireStudent(request.studentId());
        Course course = requireCourse(request.courseId());
        Examination examination = request.examinationId() == null ? null : requireExamination(request.examinationId());
        authorizeResultWrite(user, course);
        requireEnrollment(student, course);
        validateResultMarks(request.marksObtained(), request.totalMarks(), course);
        double percentage = calculatePercentage(request.marksObtained(), request.totalMarks());
        if (examination != null) {
            Optional<Result> duplicate = resultRepository.findByStudentIdAndExaminationId(student.getId(), examination.getId());
            if (duplicate.isPresent() && !duplicate.get().getId().equals(result.getId())) {
                throw new ConflictException("Result already exists for this student and examination");
            }
        }
        String status = normalizeStatus(request.status(), "PUBLISHED");

        result.setStudent(student);
        result.setCourse(course);
        result.setExamination(examination);
        result.setMarksObtained(request.marksObtained());
        result.setTotalMarks(request.totalMarks());
        result.setGrade(resolveGrade(request.grade(), percentage));
        result.setPercentage(percentage);
        result.setStatus(status);
        result.setPublishedAt("PUBLISHED".equals(status) ? LocalDateTime.now() : null);
        return toResultMap(resultRepository.save(result));
    }

    @Transactional
    public void deleteResult(String email, Long id) {
        User user = requireUserByEmail(email);
        Result result = findResult(id);
        authorizeResultWrite(user, result.getCourse());
        resultRepository.delete(result);
    }

    private void authorizeResultWrite(User user, Course course) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (user.getRole() != Role.FACULTY) {
            throw new ForbiddenException("Only faculty or administrators can manage results");
        }
        Faculty faculty = requireFacultyForUser(user);
        if (!facultyOwnsCourse(faculty, course)) {
            throw new ForbiddenException("You can only manage results for your own courses");
        }
    }

    private boolean canViewResult(User user, Result result) {
        if (user.getRole() == Role.ADMIN) {
            return true;
        }
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            return result.getStudent() != null && self.getId().equals(result.getStudent().getId());
        }
        if (user.getRole() == Role.FACULTY) {
            Faculty faculty = requireFacultyForUser(user);
            return result.getCourse() != null && facultyOwnsCourse(faculty, result.getCourse());
        }
        return false;
    }

    private static void validateResultMarks(int marksObtained, int totalMarks, Course course) {
        if (totalMarks <= 0) {
            throw new BadRequestException("Total marks must be greater than zero");
        }
        if (marksObtained < 0 || marksObtained > totalMarks) {
            throw new BadRequestException("Marks obtained must be between 0 and total marks");
        }
    }

    public List<Map<String, Object>> listAnnouncements() {
        return announcementRepository.findAll().stream()
                .sorted(Comparator.comparing(Announcement::getPublishedAt,
                        Comparator.nullsLast((left, right) -> right.compareTo(left)))
                        .thenComparing(Announcement::getId))
                .map(this::toAnnouncementMap)
                .toList();
    }

    public List<Map<String, Object>> listActiveAnnouncements() {
        return announcementRepository.findByActiveTrueOrderByPublishedAtDesc().stream()
                .map(this::toAnnouncementMap)
                .toList();
    }

    public Map<String, Object> getAnnouncement(Long id) {
        return toAnnouncementMap(findAnnouncement(id));
    }

    @Transactional
    public Map<String, Object> createAnnouncement(CampusDtos.AnnouncementRequest request) {
        requireRequest(request);
        Announcement announcement = new Announcement();
        applyAnnouncement(announcement, request);
        return toAnnouncementMap(announcementRepository.save(announcement));
    }

    @Transactional
    public Map<String, Object> updateAnnouncement(Long id, CampusDtos.AnnouncementRequest request) {
        Announcement announcement = findAnnouncement(id);
        requireRequest(request);
        applyAnnouncement(announcement, request);
        return toAnnouncementMap(announcementRepository.save(announcement));
    }

    @Transactional
    public void deleteAnnouncement(Long id) {
        announcementRepository.delete(findAnnouncement(id));
    }

    public List<Map<String, Object>> listEvents() {
        return eventRepository.findAll().stream()
                .sorted(Comparator.comparing(Event::getStartTime).thenComparing(Event::getId))
                .map(this::toEventMap)
                .toList();
    }

    public List<Map<String, Object>> listUpcomingEvents() {
        LocalDateTime now = LocalDateTime.now();
        return eventRepository.findByActiveTrueOrderByStartTimeAsc().stream()
                .filter(event -> event.getEndTime() == null || !event.getEndTime().isBefore(now))
                .map(this::toEventMap)
                .toList();
    }

    public Map<String, Object> getEvent(Long id) {
        return toEventMap(findEvent(id));
    }

    @Transactional
    public Map<String, Object> createEvent(CampusDtos.EventRequest request) {
        requireRequest(request);
        Event event = new Event();
        applyEvent(event, request);
        return toEventMap(eventRepository.save(event));
    }

    @Transactional
    public Map<String, Object> updateEvent(Long id, CampusDtos.EventRequest request) {
        Event event = findEvent(id);
        requireRequest(request);
        applyEvent(event, request);
        return toEventMap(eventRepository.save(event));
    }

    @Transactional
    public void deleteEvent(Long id) {
        eventRepository.delete(findEvent(id));
    }

    public List<Map<String, Object>> listNotifications(String email, boolean unreadOnly) {
        User user = requireUserByEmail(email);
        List<Notification> notifications = unreadOnly
                ? notificationRepository.findByUserIdAndReadFalseOrderByCreatedAtDesc(user.getId())
                : notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        return notifications.stream()
                .map(this::toNotificationMap)
                .toList();
    }

    public Map<String, Object> getNotification(Long id, String email) {
        return toNotificationMap(requireOwnedNotification(id, email));
    }

    @Transactional
    public Map<String, Object> createNotification(CampusDtos.NotificationRequest request, String email) {
        requireRequest(request);
        User user = requireUserByEmail(email);
        Notification notification = new Notification();
        applyNotification(notification, request);
        notification.setUser(user);
        return toNotificationMap(notificationRepository.save(notification));
    }

    @Transactional
    public Map<String, Object> updateNotification(Long id, CampusDtos.NotificationRequest request, String email) {
        Notification notification = requireOwnedNotification(id, email);
        requireRequest(request);
        applyNotification(notification, request);
        return toNotificationMap(notificationRepository.save(notification));
    }

    @Transactional
    public void deleteNotification(Long id, String email) {
        notificationRepository.delete(requireOwnedNotification(id, email));
    }

    private TimetableEntry findTimetableEntry(Long id) {
        return timetableEntryRepository.findById(requireId(id, "Timetable entry id"))
                .orElseThrow(() -> new ResourceNotFoundException("Timetable entry not found with id: " + id));
    }

    private AttendanceRecord findAttendanceRecord(Long id) {
        return attendanceRecordRepository.findById(requireId(id, "Attendance record id"))
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found with id: " + id));
    }

    private Assignment findAssignment(Long id) {
        return assignmentRepository.findById(requireId(id, "Assignment id"))
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
    }

    private Submission findSubmission(Long id) {
        return submissionRepository.findById(requireId(id, "Submission id"))
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + id));
    }

    private Examination findExamination(Long id) {
        return examinationRepository.findById(requireId(id, "Examination id"))
                .orElseThrow(() -> new ResourceNotFoundException("Examination not found with id: " + id));
    }

    private Result findResult(Long id) {
        return resultRepository.findById(requireId(id, "Result id"))
                .orElseThrow(() -> new ResourceNotFoundException("Result not found with id: " + id));
    }

    private Announcement findAnnouncement(Long id) {
        return announcementRepository.findById(requireId(id, "Announcement id"))
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found with id: " + id));
    }

    private Event findEvent(Long id) {
        return eventRepository.findById(requireId(id, "Event id"))
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + id));
    }

    private Notification findNotification(Long id) {
        return notificationRepository.findById(requireId(id, "Notification id"))
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + id));
    }

    private Notification requireOwnedNotification(Long id, String email) {
        Notification notification = findNotification(id);
        User user = requireUserByEmail(email);
        if (notification.getUser() == null || !user.getId().equals(notification.getUser().getId())) {
            throw new ResourceNotFoundException("Notification not found with id: " + id);
        }
        return notification;
    }

    private Course requireCourse(Long courseId) {
        Long id = requireId(courseId, "Course id");
        return courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
    }

    private Student requireStudent(Long studentId) {
        Long id = requireId(studentId, "Student id");
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
    }

    private Faculty requireFaculty(Long facultyId) {
        Long id = requireId(facultyId, "Faculty id");
        return facultyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found with id: " + id));
    }

    private Faculty findFacultyIfPresent(Long facultyId) {
        return facultyId == null ? null : requireFaculty(facultyId);
    }

    private Examination requireExamination(Long examinationId) {
        Long id = requireId(examinationId, "Examination id");
        return examinationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Examination not found with id: " + id));
    }

    private Assignment requireAssignment(Long assignmentId) {
        Long id = requireId(assignmentId, "Assignment id");
        return assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
    }

    private User requireUserByEmail(String email) {
        String normalized = trimToNull(email);
        if (normalized == null) {
            throw new BadRequestException("Authenticated user email is required");
        }
        String lower = normalized.toLowerCase(Locale.ROOT);
        return userRepository.findByEmail(lower)
                .or(() -> userRepository.findAll().stream()
                        .filter(user -> user.getEmail() != null && user.getEmail().equalsIgnoreCase(normalized))
                        .findFirst())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + normalized));
    }

    private void applyAnnouncement(Announcement announcement, CampusDtos.AnnouncementRequest request) {
        announcement.setTitle(requireText(request.title(), "Title"));
        announcement.setContent(requireText(request.content(), "Content"));
        announcement.setCategory(trimToNull(request.category()));
        announcement.setTargetRole(normalizeStatus(request.targetRole(), "ALL"));
        announcement.setPublishedAt(request.publishedAt() == null ? LocalDateTime.now() : request.publishedAt());
        announcement.setActive(request.active());
    }

    private void applyEvent(Event event, CampusDtos.EventRequest request) {
        LocalDateTime start = requireDateTime(request.startTime(), "Start time");
        LocalDateTime end = requireDateTime(request.endTime(), "End time");
        validateDateTimeRange(start, end, "Event");
        event.setTitle(requireText(request.title(), "Title"));
        event.setDescription(trimToNull(request.description()));
        event.setStartTime(start);
        event.setEndTime(end);
        event.setLocation(trimToNull(request.location()));
        event.setCategory(trimToNull(request.category()));
        event.setOrganizer(trimToNull(request.organizer()));
        event.setActive(request.active());
    }

    private void applyNotification(Notification notification, CampusDtos.NotificationRequest request) {
        notification.setTitle(requireText(request.title(), "Title"));
        notification.setMessage(requireText(request.message(), "Message"));
        notification.setType(trimToNull(request.type()));
        notification.setLinkUrl(trimToNull(request.linkUrl()));
        notification.setRead(request.read());
    }

    private Map<String, Object> toTimetableMap(TimetableEntry entry) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entry.getId());
        map.put("courseId", entry.getCourse() == null ? null : entry.getCourse().getId());
        map.put("facultyId", entry.getFaculty() == null ? null : entry.getFaculty().getId());
        map.put("dayOfWeek", entry.getDayOfWeek());
        map.put("startTime", entry.getStartTime());
        map.put("endTime", entry.getEndTime());
        map.put("room", entry.getRoom());
        map.put("semester", entry.getSemester());
        map.put("academicYear", entry.getAcademicYear());
        map.put("section", entry.getSection());
        map.put("createdAt", entry.getCreatedAt());
        map.put("updatedAt", entry.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toAttendanceMap(AttendanceRecord record) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", record.getId());
        map.put("studentId", record.getStudent() == null ? null : record.getStudent().getId());
        map.put("courseId", record.getCourse() == null ? null : record.getCourse().getId());
        map.put("courseCode", record.getCourse() == null ? null : record.getCourse().getCode());
        map.put("courseName", record.getCourse() == null ? null : record.getCourse().getName());
        map.put("attendanceDate", record.getAttendanceDate());
        map.put("status", record.getStatus());
        map.put("markedBy", record.getMarkedBy() == null ? null : record.getMarkedBy().getId());
        map.put("remarks", record.getRemarks());
        map.put("createdAt", record.getCreatedAt());
        map.put("updatedAt", record.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toAssignmentMap(Assignment assignment) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", assignment.getId());
        map.put("courseId", assignment.getCourse() == null ? null : assignment.getCourse().getId());
        map.put("title", assignment.getTitle());
        map.put("description", assignment.getDescription());
        map.put("dueDate", assignment.getDueDate());
        map.put("totalMarks", assignment.getTotalMarks());
        map.put("createdBy", assignment.getCreatedBy() == null ? null : assignment.getCreatedBy().getId());
        map.put("createdAt", assignment.getCreatedAt());
        map.put("updatedAt", assignment.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toSubmissionMap(Submission submission) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", submission.getId());
        map.put("assignmentId", submission.getAssignment() == null ? null : submission.getAssignment().getId());
        map.put("assignmentTitle", submission.getAssignment() == null ? null : submission.getAssignment().getTitle());
        map.put("courseId", submission.getAssignment() == null || submission.getAssignment().getCourse() == null ? null : submission.getAssignment().getCourse().getId());
        map.put("courseName", submission.getAssignment() == null || submission.getAssignment().getCourse() == null ? null : submission.getAssignment().getCourse().getName());
        map.put("courseCode", submission.getAssignment() == null || submission.getAssignment().getCourse() == null ? null : submission.getAssignment().getCourse().getCode());
        map.put("studentId", submission.getStudent() == null ? null : submission.getStudent().getId());
        map.put("studentName", submission.getStudent() == null ? null : ((submission.getStudent().getFirstName() + " " + submission.getStudent().getLastName()).trim()));
        map.put("studentUsn", submission.getStudent() == null ? null : submission.getStudent().getUsn());
        map.put("studentEmail", submission.getStudent() == null ? null : submission.getStudent().getEmail());
        map.put("submittedAt", submission.getSubmittedAt());
        map.put("fileName", submission.getFileName());
        map.put("fileUrl", submission.getFileUrl());
        map.put("marksObtained", submission.getMarksObtained());
        map.put("status", submission.getStatus());
        map.put("feedback", submission.getFeedback());
        map.put("createdAt", submission.getCreatedAt());
        map.put("updatedAt", submission.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toExaminationMap(Examination examination) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", examination.getId());
        map.put("courseId", examination.getCourse() == null ? null : examination.getCourse().getId());
        map.put("title", examination.getTitle());
        map.put("examType", examination.getExamType());
        map.put("examDate", examination.getExamDate());
        map.put("startTime", examination.getStartTime());
        map.put("endTime", examination.getEndTime());
        map.put("durationMinutes", examination.getDurationMinutes());
        map.put("totalMarks", examination.getTotalMarks());
        map.put("location", examination.getLocation());
        map.put("createdAt", examination.getCreatedAt());
        map.put("updatedAt", examination.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toResultMap(Result result) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", result.getId());
        map.put("studentId", result.getStudent() == null ? null : result.getStudent().getId());
        map.put("courseId", result.getCourse() == null ? null : result.getCourse().getId());
        map.put("examinationId", result.getExamination() == null ? null : result.getExamination().getId());
        map.put("marksObtained", result.getMarksObtained());
        map.put("totalMarks", result.getTotalMarks());
        map.put("grade", result.getGrade());
        map.put("percentage", result.getPercentage());
        map.put("status", result.getStatus());
        map.put("publishedAt", result.getPublishedAt());
        map.put("createdAt", result.getCreatedAt());
        map.put("updatedAt", result.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toAnnouncementMap(Announcement announcement) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", announcement.getId());
        map.put("title", announcement.getTitle());
        map.put("content", announcement.getContent());
        map.put("category", announcement.getCategory());
        map.put("targetRole", announcement.getTargetRole());
        map.put("authorId", announcement.getAuthor() == null ? null : announcement.getAuthor().getId());
        map.put("publishedAt", announcement.getPublishedAt());
        map.put("active", announcement.isActive());
        map.put("createdAt", announcement.getCreatedAt());
        map.put("updatedAt", announcement.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toEventMap(Event event) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", event.getId());
        map.put("title", event.getTitle());
        map.put("description", event.getDescription());
        map.put("startTime", event.getStartTime());
        map.put("endTime", event.getEndTime());
        map.put("location", event.getLocation());
        map.put("category", event.getCategory());
        map.put("organizer", event.getOrganizer());
        map.put("active", event.isActive());
        map.put("createdAt", event.getCreatedAt());
        map.put("updatedAt", event.getUpdatedAt());
        return map;
    }

    private Map<String, Object> toNotificationMap(Notification notification) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", notification.getId());
        map.put("userId", notification.getUser() == null ? null : notification.getUser().getId());
        map.put("title", notification.getTitle());
        map.put("message", notification.getMessage());
        map.put("type", notification.getType());
        map.put("read", notification.isRead());
        map.put("linkUrl", notification.getLinkUrl());
        map.put("createdAt", notification.getCreatedAt());
        map.put("updatedAt", notification.getUpdatedAt());
        return map;
    }

    private static void requireRequest(Object request) {
        if (request == null) {
            throw new BadRequestException("Request body is required");
        }
    }

    private static Long requireId(Long id, String label) {
        if (id == null || id <= 0) {
            throw new BadRequestException(label + " is required");
        }
        return id;
    }

    private static String requireText(String value, String label) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            throw new BadRequestException(label + " is required");
        }
        return trimmed;
    }

    private static LocalDate requireDate(LocalDate value, String label) {
        if (value == null) {
            throw new BadRequestException(label + " is required");
        }
        return value;
    }

    private static LocalDateTime requireDateTime(LocalDateTime value, String label) {
        if (value == null) {
            throw new BadRequestException(label + " is required");
        }
        return value;
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String normalizeStatus(String value, String defaultStatus) {
        String trimmed = trimToNull(value);
        return trimmed == null ? defaultStatus : trimmed.toUpperCase(Locale.ROOT);
    }

    private static void validateSemester(int semester) {
        if (semester < 1 || semester > 12) {
            throw new BadRequestException("Semester must be between 1 and 12");
        }
    }

    private static void validateDateRange(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BadRequestException("From date must be on or before to date");
        }
    }

    private static void validateAttendanceDate(LocalDate attendanceDate) {
        if (attendanceDate.isAfter(LocalDate.now())) {
            throw new BadRequestException("Attendance date cannot be in the future");
        }
    }

    private static String requireAttendanceStatus(String status) {
        String normalized = normalizeStatus(status, null);
        if (normalized == null || !ALLOWED_ATTENDANCE_STATUSES.contains(normalized)) {
            throw new BadRequestException("Attendance status must be PRESENT or ABSENT");
        }
        return normalized;
    }

    private static void validateRequiredTimeRange(LocalTime start, LocalTime end, String label) {
        if (start == null || end == null) {
            throw new BadRequestException(label + " start time and end time are required");
        }
        validateOptionalTimeRange(start, end, label);
    }

    private static void validateOptionalTimeRange(LocalTime start, LocalTime end, String label) {
        if (start != null && end != null && !end.isAfter(start)) {
            throw new BadRequestException(label + " end time must be after start time");
        }
    }

    private static void validateDateTimeRange(LocalDateTime start, LocalDateTime end, String label) {
        if (!end.isAfter(start)) {
            throw new BadRequestException(label + " end time must be after start time");
        }
    }

    private static void validateDuration(Integer durationMinutes) {
        if (durationMinutes != null && durationMinutes <= 0) {
            throw new BadRequestException("Duration must be greater than zero");
        }
    }

    private static void validateTotalMarks(int totalMarks, String label) {
        if (totalMarks <= 0) {
            throw new BadRequestException(label + " must be greater than zero");
        }
    }

    private static void validateSubmissionMarks(Integer marksObtained, int totalMarks) {
        if (marksObtained == null) {
            return;
        }
        if (marksObtained < 0) {
            throw new BadRequestException("Marks obtained cannot be negative");
        }
        if (marksObtained > totalMarks) {
            throw new BadRequestException("Marks obtained cannot exceed total marks");
        }
    }

    private static double calculatePercentage(int marksObtained, int totalMarks) {
        validateTotalMarks(totalMarks, "Total marks");
        if (marksObtained < 0) {
            throw new BadRequestException("Marks obtained cannot be negative");
        }
        if (marksObtained > totalMarks) {
            throw new BadRequestException("Marks obtained cannot exceed total marks");
        }
        return marksObtained * 100.0 / totalMarks;
    }

    private static String resolveGrade(String grade, double percentage) {
        String trimmed = trimToNull(grade);
        return trimmed == null ? defaultGrade(percentage) : trimmed.toUpperCase(Locale.ROOT);
    }

    private static String defaultGrade(double percentage) {
        if (percentage >= 90) {
            return "A";
        }
        if (percentage >= 80) {
            return "B";
        }
        if (percentage >= 70) {
            return "C";
        }
        if (percentage >= 60) {
            return "D";
        }
        return "F";
    }
}






