package com.gmu.university.service;

import com.gmu.university.dto.AcademicDtos.CourseRequest;
import com.gmu.university.dto.AcademicDtos.DepartmentRequest;
import com.gmu.university.dto.AcademicDtos.EnrollmentRequest;
import com.gmu.university.dto.AcademicDtos.FacultyRequest;
import com.gmu.university.dto.AcademicDtos.StudentRequest;
import com.gmu.university.entity.Course;
import com.gmu.university.entity.Department;
import com.gmu.university.entity.Enrollment;
import com.gmu.university.entity.Faculty;
import com.gmu.university.entity.Student;
import com.gmu.university.entity.User;
import com.gmu.university.exception.BadRequestException;
import com.gmu.university.exception.ConflictException;
import com.gmu.university.exception.ForbiddenException;
import com.gmu.university.exception.ResourceNotFoundException;
import com.gmu.university.repository.CourseRepository;
import com.gmu.university.repository.DepartmentRepository;
import com.gmu.university.repository.EnrollmentRepository;
import com.gmu.university.repository.FacultyRepository;
import com.gmu.university.repository.StudentRepository;
import com.gmu.university.repository.UserRepository;
import com.gmu.university.security.Role;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
public class AcademicService {

    private final DepartmentRepository departmentRepository;
    private final FacultyRepository facultyRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AcademicService(DepartmentRepository departmentRepository, FacultyRepository facultyRepository,
                           StudentRepository studentRepository, CourseRepository courseRepository,
                           EnrollmentRepository enrollmentRepository, UserRepository userRepository,
                           PasswordEncoder passwordEncoder) {
        this.departmentRepository = departmentRepository;
        this.facultyRepository = facultyRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listDepartments() {
        return departmentRepository.findAll().stream().map(this::toDepartmentMap).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDepartment(Long id) {
        return toDepartmentMap(findDepartment(id));
    }

    @Transactional
    public Map<String, Object> createDepartment(DepartmentRequest request) {
        if (departmentRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("Department code already exists");
        }
        if (departmentRepository.existsByNameIgnoreCase(request.name())) {
            throw new ConflictException("Department name already exists");
        }
        Department department = new Department();
        applyDepartment(department, request);
        return toDepartmentMap(departmentRepository.save(department));
    }

    @Transactional
    public Map<String, Object> updateDepartment(Long id, DepartmentRequest request) {
        Department department = findDepartment(id);
        if (!department.getCode().equalsIgnoreCase(request.code()) && departmentRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("Department code already exists");
        }
        if (!department.getName().equalsIgnoreCase(request.name()) && departmentRepository.existsByNameIgnoreCase(request.name())) {
            throw new ConflictException("Department name already exists");
        }
        applyDepartment(department, request);
        return toDepartmentMap(departmentRepository.save(department));
    }

    @Transactional
    public void deleteDepartment(Long id) {
        Department department = findDepartment(id);
        departmentRepository.delete(department);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listFaculty() {
        return facultyRepository.findAll().stream().map(this::toFacultyMap).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getFaculty(Long id) {
        return toFacultyMap(findFaculty(id));
    }

    @Transactional
    public Map<String, Object> createFaculty(FacultyRequest request) {
        if (facultyRepository.existsByEmployeeId(request.employeeId())) {
            throw new ConflictException("Faculty employeeId already exists");
        }
        if (facultyRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException("Faculty email already exists");
        }
        String fullName = fullName(request.firstName(), request.lastName());
        User user = createUser(request.email(), request.initialPassword(), Role.FACULTY, fullName);
        Faculty faculty = new Faculty();
        applyFaculty(faculty, request);
        faculty.setUser(user);
        return toFacultyMap(facultyRepository.save(faculty));
    }

    @Transactional
    public Map<String, Object> updateFaculty(String email, Long id, FacultyRequest request) {
        User user = requireUserByEmail(email);
        Faculty faculty = findFaculty(id);
        if (user.getRole() == Role.FACULTY) {
            Faculty self = facultyRepository.findByEmailIgnoreCase(user.getEmail()).orElseThrow(() -> new ForbiddenException("No faculty profile is linked to the signed-in account"));
            if (!self.getId().equals(faculty.getId())) { throw new ForbiddenException("You can only update your own profile"); }
        } else if (user.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You are not allowed to update this faculty record");
        }
        if (!faculty.getEmployeeId().equals(request.employeeId()) && facultyRepository.existsByEmployeeId(request.employeeId())) {
            throw new ConflictException("Faculty employeeId already exists");
        }
        if (!faculty.getEmail().equalsIgnoreCase(request.email()) && facultyRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException("Faculty email already exists");
        }
        applyFaculty(faculty, request);
        String fullName = fullName(request.firstName(), request.lastName());
        if (faculty.getUser() == null) {
            if (hasText(request.initialPassword())) {
                faculty.setUser(createUser(request.email(), request.initialPassword(), Role.FACULTY, fullName));
            }
        } else {
            syncUser(faculty.getUser(), request.email(), fullName, request.initialPassword());
        }
        return toFacultyMap(facultyRepository.save(faculty));
    }

    @Transactional
    public void deleteFaculty(Long id) {
        facultyRepository.delete(findFaculty(id));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listStudents(String email) {
        User user = requireUserByEmail(email);
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            return List.of(toStudentMap(self));
        }
        return studentRepository.findAll().stream().map(this::toStudentMap).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStudent(String email, Long id) {
        User user = requireUserByEmail(email);
        Student student = findStudent(id);
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            if (!self.getId().equals(student.getId())) {
                throw new ForbiddenException("You are not allowed to view this student record");
            }
        }
        return toStudentMap(student);
    }

    private User requireUserByEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ForbiddenException("Authentication is required");
        }
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ForbiddenException("Authenticated user was not found"));
    }

    private Student requireStudentForUser(User user) {
        return studentRepository.findByEmailIgnoreCase(user.getEmail())
                .orElseThrow(() -> new ForbiddenException("No student profile is linked to the signed-in account"));
    }

    @Transactional
    public Map<String, Object> createStudent(StudentRequest request) {
        if (studentRepository.existsByUsn(request.usn())) {
            throw new ConflictException("Student USN already exists");
        }
        if (studentRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException("Student email already exists");
        }
        String fullName = fullName(request.firstName(), request.lastName());
        User user = createUser(request.email(), request.initialPassword(), Role.STUDENT, fullName);
        Student student = new Student();
        applyStudent(student, request);
        student.setUser(user);
        return toStudentMap(studentRepository.save(student));
    }

    @Transactional
    public Map<String, Object> updateStudent(String email, Long id, StudentRequest request) {
        User user = requireUserByEmail(email);
        Student student = findStudent(id);
        if (user.getRole() == Role.STUDENT) {
            Student self = requireStudentForUser(user);
            if (!self.getId().equals(student.getId())) { throw new ForbiddenException("You can only update your own profile"); }
        } else if (user.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You are not allowed to update this student record");
        }
        if (!student.getUsn().equals(request.usn()) && studentRepository.existsByUsn(request.usn())) {
            throw new ConflictException("Student USN already exists");
        }
        if (!student.getEmail().equalsIgnoreCase(request.email()) && studentRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException("Student email already exists");
        }
        applyStudent(student, request);
        String fullName = fullName(request.firstName(), request.lastName());
        if (student.getUser() == null) {
            if (hasText(request.initialPassword())) {
                student.setUser(createUser(request.email(), request.initialPassword(), Role.STUDENT, fullName));
            }
        } else {
            syncUser(student.getUser(), request.email(), fullName, request.initialPassword());
        }
        return toStudentMap(studentRepository.save(student));
    }

    @Transactional
    public void deleteStudent(Long id) {
        studentRepository.delete(findStudent(id));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listCourses() {
        return courseRepository.findAll().stream().map(this::toCourseMap).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCourse(Long id) {
        return toCourseMap(findCourse(id));
    }

    @Transactional
    public Map<String, Object> createCourse(CourseRequest request) {
        if (courseRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("Course code already exists");
        }
        Course course = new Course();
        applyCourse(course, request);
        return toCourseMap(courseRepository.save(course));
    }

    @Transactional
    public Map<String, Object> updateCourse(Long id, CourseRequest request) {
        Course course = findCourse(id);
        if (!course.getCode().equalsIgnoreCase(request.code()) && courseRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("Course code already exists");
        }
        applyCourse(course, request);
        return toCourseMap(courseRepository.save(course));
    }

    @Transactional
    public void deleteCourse(Long id) {
        courseRepository.delete(findCourse(id));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listEnrollments() {
        return enrollmentRepository.findAll().stream().map(this::toEnrollmentMap).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getEnrollment(Long id) {
        return toEnrollmentMap(findEnrollment(id));
    }

    @Transactional
    public Map<String, Object> createEnrollment(EnrollmentRequest request) {
        if (enrollmentRepository.existsByStudentIdAndCourseIdAndAcademicYearAndSemester(
                request.studentId(), request.courseId(), request.academicYear(), request.semester())) {
            throw new ConflictException("Enrollment already exists for this student, course, year, and semester");
        }
        Enrollment enrollment = new Enrollment();
        applyEnrollment(enrollment, request);
        if (enrollment.getEnrolledAt() == null) {
            enrollment.setEnrolledAt(LocalDateTime.now());
        }
        return toEnrollmentMap(enrollmentRepository.save(enrollment));
    }

    @Transactional
    public Map<String, Object> updateEnrollment(Long id, EnrollmentRequest request) {
        Enrollment enrollment = findEnrollment(id);
        boolean changed = !enrollment.getStudent().getId().equals(request.studentId())
                || !enrollment.getCourse().getId().equals(request.courseId())
                || !enrollment.getAcademicYear().equals(request.academicYear())
                || enrollment.getSemester() != request.semester();
        if (changed && enrollmentRepository.existsByStudentIdAndCourseIdAndAcademicYearAndSemester(
                request.studentId(), request.courseId(), request.academicYear(), request.semester())) {
            throw new ConflictException("Enrollment already exists for this student, course, year, and semester");
        }
        applyEnrollment(enrollment, request);
        if (enrollment.getEnrolledAt() == null) {
            enrollment.setEnrolledAt(LocalDateTime.now());
        }
        return toEnrollmentMap(enrollmentRepository.save(enrollment));
    }

    @Transactional
    public void deleteEnrollment(Long id) {
        enrollmentRepository.delete(findEnrollment(id));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSummaryReport() {
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("departments", departmentRepository.count());
        report.put("faculty", facultyRepository.count());
        report.put("students", studentRepository.count());
        report.put("courses", courseRepository.count());
        report.put("enrollments", enrollmentRepository.count());
        report.put("activeStudents", studentRepository.findByStatusIgnoreCase("ACTIVE").size());
        List<Map<String, Object>> byDepartment = new ArrayList<>();
        for (Department department : departmentRepository.findAll()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", department.getId());
            row.put("name", department.getName());
            row.put("students", studentRepository.findByDepartmentId(department.getId()).size());
            row.put("faculty", facultyRepository.findByDepartmentId(department.getId()).size());
            row.put("courses", courseRepository.findByDepartmentId(department.getId()).size());
            byDepartment.add(row);
        }
        report.put("byDepartment", byDepartment);
        return report;
    }

    private Department findDepartment(Long id) {
        return departmentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Department not found: " + id));
    }

    private Faculty findFaculty(Long id) {
        return facultyRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Faculty not found: " + id));
    }

    private Student findStudent(Long id) {
        return studentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Student not found: " + id));
    }

    private Course findCourse(Long id) {
        return courseRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Course not found: " + id));
    }

    private Enrollment findEnrollment(Long id) {
        return enrollmentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Enrollment not found: " + id));
    }

    private User createUser(String email, String initialPassword, Role role, String fullName) {
        requireInitialPassword(initialPassword);
        String normalizedEmail = normalizeEmail(email);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }
        User user = new User(normalizedEmail, passwordEncoder.encode(initialPassword), role, fullName);
        return userRepository.save(user);
    }

    private void syncUser(User user, String email, String fullName, String initialPassword) {
        String normalizedEmail = normalizeEmail(email);
        Optional<User> byEmail = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (byEmail.isPresent() && !byEmail.get().getId().equals(user.getId())) {
            throw new ConflictException("An account with this email already exists");
        }
        user.setEmail(normalizedEmail);
        user.setFullName(fullName);
        if (hasText(initialPassword)) {
            requireInitialPassword(initialPassword);
            user.setPasswordHash(passwordEncoder.encode(initialPassword));
        }
        userRepository.save(user);
    }

    private static void requireInitialPassword(String password) {
        if (!hasText(password)) {
            throw new BadRequestException("Initial password is required when creating a user account");
        }
        int byteLength = password.getBytes(StandardCharsets.UTF_8).length;
        if (password.length() < 8 || byteLength > 72) {
            throw new BadRequestException("Initial password must be between 8 and 72 characters");
        }
        boolean hasLetter = password.chars().anyMatch(Character::isLetter);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        if (!hasLetter || !hasDigit) {
            throw new BadRequestException("Initial password must include at least one letter and one digit");
        }
    }

    private static String normalizeEmail(String email) {
        String trimmed = email == null ? "" : email.trim();
        if (trimmed.isEmpty()) {
            throw new BadRequestException("Email is required");
        }
        return trimmed.toLowerCase(Locale.ROOT);
    }

    private static String fullName(String firstName, String lastName) {
        return (firstName.trim() + " " + lastName.trim()).trim();
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }


    private void applyDepartment(Department department, DepartmentRequest request) {
        department.setName(request.name());
        department.setCode(request.code());
        department.setHead(request.head());
        department.setDescription(request.description());
    }

    private void applyFaculty(Faculty faculty, FacultyRequest request) {
        faculty.setEmployeeId(request.employeeId());
        faculty.setFirstName(request.firstName());
        faculty.setLastName(request.lastName());
        faculty.setEmail(normalizeEmail(request.email()));
        faculty.setPhone(request.phone());
        faculty.setDepartment(findDepartment(request.departmentId()));
        faculty.setDesignation(request.designation());
        faculty.setJoinDate(request.joinDate());
    }

    private void applyStudent(Student student, StudentRequest request) {
        student.setUsn(request.usn());
        student.setFirstName(request.firstName());
        student.setLastName(request.lastName());
        student.setEmail(normalizeEmail(request.email()));
        student.setPhone(request.phone());
        student.setDepartment(findDepartment(request.departmentId()));
        student.setSemester(request.semester());
        student.setEnrollmentDate(request.enrollmentDate());
        if (request.status() != null && !request.status().isBlank()) {
            student.setStatus(request.status());
        }
    }

    private void applyCourse(Course course, CourseRequest request) {
        course.setCode(request.code());
        course.setName(request.name());
        course.setDepartment(findDepartment(request.departmentId()));
        course.setFaculty(request.facultyId() != null ? findFaculty(request.facultyId()) : null);
        course.setCredits(request.credits());
        course.setSemester(request.semester());
        course.setDescription(request.description());
    }

    private void applyEnrollment(Enrollment enrollment, EnrollmentRequest request) {
        enrollment.setStudent(findStudent(request.studentId()));
        enrollment.setCourse(findCourse(request.courseId()));
        enrollment.setAcademicYear(request.academicYear());
        enrollment.setSemester(request.semester());
        if (request.status() != null && !request.status().isBlank()) {
            enrollment.setStatus(request.status());
        }
    }

    private Map<String, Object> toDepartmentMap(Department department) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", department.getId());
        map.put("name", department.getName());
        map.put("code", department.getCode());
        map.put("head", department.getHead());
        map.put("description", department.getDescription());
        return map;
    }

    private Map<String, Object> toFacultyMap(Faculty faculty) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", faculty.getId());
        map.put("employeeId", faculty.getEmployeeId());
        map.put("firstName", faculty.getFirstName());
        map.put("lastName", faculty.getLastName());
        map.put("email", faculty.getEmail());
        map.put("phone", faculty.getPhone());
        putDepartment(map, faculty.getDepartment());
        map.put("designation", faculty.getDesignation());
        map.put("joinDate", faculty.getJoinDate());
        return map;
    }

    private Map<String, Object> toStudentMap(Student student) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", student.getId());
        map.put("usn", student.getUsn());
        map.put("firstName", student.getFirstName());
        map.put("lastName", student.getLastName());
        map.put("email", student.getEmail());
        map.put("phone", student.getPhone());
        putDepartment(map, student.getDepartment());
        map.put("semester", student.getSemester());
        map.put("enrollmentDate", student.getEnrollmentDate());
        map.put("status", student.getStatus());
        return map;
    }

    private Map<String, Object> toCourseMap(Course course) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", course.getId());
        map.put("code", course.getCode());
        map.put("name", course.getName());
        putDepartment(map, course.getDepartment());
        Faculty faculty = course.getFaculty();
        if (faculty != null) {
            map.put("facultyId", faculty.getId());
            Map<String, Object> facultyMap = new LinkedHashMap<>();
            facultyMap.put("id", faculty.getId());
            facultyMap.put("employeeId", faculty.getEmployeeId());
            facultyMap.put("firstName", faculty.getFirstName());
            facultyMap.put("lastName", faculty.getLastName());
            map.put("faculty", facultyMap);
        } else {
            map.put("facultyId", null);
        }
        map.put("credits", course.getCredits());
        map.put("semester", course.getSemester());
        map.put("description", course.getDescription());
        return map;
    }

    private Map<String, Object> toEnrollmentMap(Enrollment enrollment) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", enrollment.getId());
        Student student = enrollment.getStudent();
        Course course = enrollment.getCourse();
        map.put("studentId", student != null ? student.getId() : null);
        map.put("courseId", course != null ? course.getId() : null);
        if (student != null) {
            Map<String, Object> studentMap = new LinkedHashMap<>();
            studentMap.put("id", student.getId());
            studentMap.put("usn", student.getUsn());
            studentMap.put("firstName", student.getFirstName());
            studentMap.put("lastName", student.getLastName());
            map.put("student", studentMap);
        }
        if (course != null) {
            Map<String, Object> courseMap = new LinkedHashMap<>();
            courseMap.put("id", course.getId());
            courseMap.put("code", course.getCode());
            courseMap.put("name", course.getName());
            map.put("course", courseMap);
        }
        map.put("academicYear", enrollment.getAcademicYear());
        map.put("semester", enrollment.getSemester());
        map.put("status", enrollment.getStatus());
        map.put("enrolledAt", enrollment.getEnrolledAt());
        return map;
    }

    private void putDepartment(Map<String, Object> map, Department department) {
        if (department != null) {
            map.put("departmentId", department.getId());
            Map<String, Object> deptMap = new LinkedHashMap<>();
            deptMap.put("id", department.getId());
            deptMap.put("name", department.getName());
            deptMap.put("code", department.getCode());
            map.put("department", deptMap);
        } else {
            map.put("departmentId", null);
        }
    }
}


