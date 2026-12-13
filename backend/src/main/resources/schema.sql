CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    email VARCHAR(120) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS departments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    code VARCHAR(20) NOT NULL,
    head VARCHAR(120),
    description VARCHAR(500),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_department_code (code),
    UNIQUE KEY uk_department_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS faculty (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id VARCHAR(40) NOT NULL,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(40),
    department_id BIGINT,
    designation VARCHAR(80),
    join_date DATE,
    user_id BIGINT,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_faculty_employee_id (employee_id),
    UNIQUE KEY uk_faculty_email (email),
    KEY idx_faculty_department (department_id),
    KEY idx_faculty_user (user_id),
    CONSTRAINT fk_faculty_department FOREIGN KEY (department_id) REFERENCES departments (id),
    CONSTRAINT fk_faculty_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS students (
    id BIGINT NOT NULL AUTO_INCREMENT,
    usn VARCHAR(40) NOT NULL,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(40),
    department_id BIGINT,
    semester INT NOT NULL,
    enrollment_date DATE,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    user_id BIGINT,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_student_usn (usn),
    UNIQUE KEY uk_student_email (email),
    KEY idx_student_department (department_id),
    KEY idx_student_user (user_id),
    CONSTRAINT fk_student_department FOREIGN KEY (department_id) REFERENCES departments (id),
    CONSTRAINT fk_student_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS courses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(30) NOT NULL,
    name VARCHAR(160) NOT NULL,
    department_id BIGINT,
    faculty_id BIGINT,
    credits INT NOT NULL,
    semester INT NOT NULL,
    description VARCHAR(500),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_course_code (code),
    KEY idx_course_department (department_id),
    KEY idx_course_faculty (faculty_id),
    CONSTRAINT fk_course_department FOREIGN KEY (department_id) REFERENCES departments (id),
    CONSTRAINT fk_course_faculty FOREIGN KEY (faculty_id) REFERENCES faculty (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enrollments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    student_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    semester INT NOT NULL,
    status VARCHAR(20) DEFAULT 'ENROLLED',
    enrolled_at DATETIME(6),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_enrollment_student_course_term (student_id, course_id, academic_year, semester),
    KEY idx_enrollment_course (course_id),
    CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES students (id),
    CONSTRAINT fk_enrollment_course FOREIGN KEY (course_id) REFERENCES courses (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS timetable_entries (
    id BIGINT NOT NULL AUTO_INCREMENT,
    course_id BIGINT NOT NULL,
    faculty_id BIGINT,
    day_of_week VARCHAR(20) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room VARCHAR(40),
    semester INT NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    section VARCHAR(20),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_timetable_course (course_id),
    KEY idx_timetable_faculty (faculty_id),
    KEY idx_timetable_term (semester, academic_year),
    CONSTRAINT fk_timetable_course FOREIGN KEY (course_id) REFERENCES courses (id),
    CONSTRAINT fk_timetable_faculty FOREIGN KEY (faculty_id) REFERENCES faculty (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance_records (
    id BIGINT NOT NULL AUTO_INCREMENT,
    student_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    marked_by BIGINT,
    remarks VARCHAR(500),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_attendance_student_course_date (student_id, course_id, attendance_date),
    KEY idx_attendance_course_date (course_id, attendance_date),
    KEY idx_attendance_marked_by (marked_by),
    CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) REFERENCES students (id),
    CONSTRAINT fk_attendance_course FOREIGN KEY (course_id) REFERENCES courses (id),
    CONSTRAINT fk_attendance_marked_by FOREIGN KEY (marked_by) REFERENCES faculty (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assignments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    course_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(2000),
    due_date DATETIME(6) NOT NULL,
    total_marks INT NOT NULL,
    created_by BIGINT,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_assignment_course (course_id),
    KEY idx_assignment_created_by (created_by),
    CONSTRAINT fk_assignment_course FOREIGN KEY (course_id) REFERENCES courses (id),
    CONSTRAINT fk_assignment_created_by FOREIGN KEY (created_by) REFERENCES faculty (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assignment_submissions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    assignment_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    submitted_at DATETIME(6),
    file_name VARCHAR(255),
    file_url VARCHAR(1000),
    marks_obtained INT,
    status VARCHAR(20) DEFAULT 'SUBMITTED',
    feedback VARCHAR(1000),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_submission_assignment_student (assignment_id, student_id),
    KEY idx_submission_student (student_id),
    CONSTRAINT fk_submission_assignment FOREIGN KEY (assignment_id) REFERENCES assignments (id),
    CONSTRAINT fk_submission_student FOREIGN KEY (student_id) REFERENCES students (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS examinations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    course_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    exam_type VARCHAR(40) NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    duration_minutes INT,
    total_marks INT NOT NULL,
    location VARCHAR(120),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_examination_course (course_id),
    KEY idx_examination_date (exam_date),
    CONSTRAINT fk_examination_course FOREIGN KEY (course_id) REFERENCES courses (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS results (
    id BIGINT NOT NULL AUTO_INCREMENT,
    student_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    examination_id BIGINT,
    marks_obtained INT NOT NULL,
    total_marks INT NOT NULL,
    grade VARCHAR(10),
    percentage DOUBLE NOT NULL,
    status VARCHAR(20) DEFAULT 'PUBLISHED',
    published_at DATETIME(6),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_result_student_examination (student_id, examination_id),
    KEY idx_result_course (course_id),
    KEY idx_result_examination (examination_id),
    CONSTRAINT fk_result_student FOREIGN KEY (student_id) REFERENCES students (id),
    CONSTRAINT fk_result_course FOREIGN KEY (course_id) REFERENCES courses (id),
    CONSTRAINT fk_result_examination FOREIGN KEY (examination_id) REFERENCES examinations (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcements (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    content VARCHAR(4000) NOT NULL,
    category VARCHAR(40),
    target_role VARCHAR(20) DEFAULT 'ALL',
    author_id BIGINT,
    published_at DATETIME(6),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_announcement_author (author_id),
    KEY idx_announcement_active (active, published_at),
    CONSTRAINT fk_announcement_author FOREIGN KEY (author_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(3000),
    start_time DATETIME(6) NOT NULL,
    end_time DATETIME(6) NOT NULL,
    location VARCHAR(160),
    category VARCHAR(40),
    organizer VARCHAR(120),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_event_start (start_time),
    KEY idx_event_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message VARCHAR(2000) NOT NULL,
    type VARCHAR(40),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    link_url VARCHAR(500),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_notification_user (user_id, created_at),
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS feedback_campaigns (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(1000),
    instructions VARCHAR(2000),
    category VARCHAR(60) NOT NULL,
    target_role VARCHAR(20) NOT NULL DEFAULT 'STUDENT',
    department_id BIGINT,
    course_id BIGINT,
    faculty_id BIGINT,
    start_at DATETIME(6),
    close_at DATETIME(6),
    anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    response_required BOOLEAN NOT NULL DEFAULT TRUE,
    allow_multiple_responses BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_by BIGINT,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_feedback_campaign_status (status, created_at),
    KEY idx_feedback_campaign_target (target_role, status),
    CONSTRAINT fk_feedback_campaign_department FOREIGN KEY (department_id) REFERENCES departments (id),
    CONSTRAINT fk_feedback_campaign_course FOREIGN KEY (course_id) REFERENCES courses (id),
    CONSTRAINT fk_feedback_campaign_faculty FOREIGN KEY (faculty_id) REFERENCES faculty (id),
    CONSTRAINT fk_feedback_campaign_created_by FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS feedback (
    id BIGINT NOT NULL AUTO_INCREMENT,
    campaign_id BIGINT,
    submitter_user_id BIGINT,
    submitter_role VARCHAR(20),
    submitter_name VARCHAR(120),
    category VARCHAR(40) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message VARCHAR(3000) NOT NULL,
    rating INT NOT NULL,
    anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    response VARCHAR(2000),
    responded_by BIGINT,
    responded_at DATETIME(6),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_feedback_submitter (submitter_user_id, created_at),
    KEY idx_feedback_status (status, created_at),
    KEY idx_feedback_campaign (campaign_id, created_at),
    CONSTRAINT fk_feedback_campaign FOREIGN KEY (campaign_id) REFERENCES feedback_campaigns (id),
    CONSTRAINT fk_feedback_submitter FOREIGN KEY (submitter_user_id) REFERENCES users (id),
    CONSTRAINT fk_feedback_responded_by FOREIGN KEY (responded_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS feedback_submission_receipts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    campaign_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    feedback_id BIGINT,
    submitted_at DATETIME(6),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_feedback_receipt_campaign_user (campaign_id, user_id),
    KEY idx_feedback_receipt_user (user_id),
    CONSTRAINT fk_feedback_receipt_campaign FOREIGN KEY (campaign_id) REFERENCES feedback_campaigns (id),
    CONSTRAINT fk_feedback_receipt_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_feedback_receipt_feedback FOREIGN KEY (feedback_id) REFERENCES feedback (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO departments (id, name, code, head, description) VALUES
    (1, 'Computer Science and Engineering', 'CSE', 'Dr. Sarah Chen', 'Core department for computing, software and systems programs.'),
    (2, 'Information Science and Engineering', 'ISE', 'Dr. Ramesh Rao', 'Department for information systems, networks and data science.'),
    (3, 'Electronics and Communication Engineering', 'ECE', 'Dr. Priya Nair', 'Department for electronics, communications and embedded systems.'),
    (4, 'Mechanical Engineering', 'ME', 'Dr. Arjun Mehta', 'Department for design, manufacturing and thermal systems.'),
    (5, 'Business Administration', 'MBA', 'Dr. Anita Verma', 'Department for management, finance and entrepreneurship.'),
    (6, 'Mathematics and Statistics', 'MATH', 'Dr. Kavita Iyer', 'Department supporting quantitative foundations across programs.');

INSERT IGNORE INTO faculty (id, employee_id, first_name, last_name, email, phone, department_id, designation, join_date) VALUES
    (1, 'FAC001', 'Sarah', 'Chen', 'dr.sarah.chen@gmu.edu', '+91 98800 11101', 1, 'Professor', '2014-07-01'),
    (2, 'FAC002', 'Ramesh', 'Rao', 'dr.ramesh.rao@gmu.edu', '+91 98800 11102', 2, 'Associate Professor', '2016-01-15'),
    (3, 'FAC003', 'Priya', 'Nair', 'dr.priya.nair@gmu.edu', '+91 98800 11103', 3, 'Assistant Professor', '2019-08-01'),
    (4, 'FAC004', 'Arjun', 'Mehta', 'dr.arjun.mehta@gmu.edu', '+91 98800 11104', 4, 'Professor', '2012-03-12'),
    (5, 'FAC005', 'Anita', 'Verma', 'dr.anita.verma@gmu.edu', '+91 98800 11105', 5, 'Associate Professor', '2017-09-05');

INSERT IGNORE INTO students (id, usn, first_name, last_name, email, phone, department_id, semester, enrollment_date, status) VALUES
    (1, 'GMU2023001', 'Alice', 'Johnson', 'alice.johnson@gmu.edu', '+91 99000 20001', 1, 6, '2023-08-01', 'ACTIVE'),
    (2, 'GMU2023002', 'Rahul', 'Sharma', 'rahul.sharma@gmu.edu', '+91 99000 20002', 1, 6, '2023-08-01', 'ACTIVE'),
    (3, 'GMU2023003', 'Meera', 'Iyer', 'meera.iyer@gmu.edu', '+91 99000 20003', 2, 4, '2023-08-01', 'ACTIVE'),
    (4, 'GMU2023004', 'Karan', 'Patel', 'karan.patel@gmu.edu', '+91 99000 20004', 3, 6, '2023-08-01', 'ACTIVE'),
    (5, 'GMU2023005', 'Sneha', 'Rao', 'sneha.rao@gmu.edu', '+91 99000 20005', 5, 2, '2025-01-10', 'ACTIVE');

INSERT IGNORE INTO courses (id, code, name, department_id, faculty_id, credits, semester, description) VALUES
    (1, 'CSE301', 'Data Structures and Algorithms', 1, 1, 4, 6, 'Linear data structures, trees, graphs and algorithm analysis.'),
    (2, 'CSE302', 'Database Management Systems', 1, 1, 4, 6, 'Relational models, SQL, normalization and transaction processing.'),
    (3, 'ISE301', 'Computer Networks', 2, 2, 4, 6, 'Network architecture, protocols, routing and security fundamentals.'),
    (4, 'ECE301', 'Digital Signal Processing', 3, 3, 4, 6, 'Discrete-time signals, filters, transforms and applications.'),
    (5, 'ME301', 'Thermodynamics', 4, 4, 4, 6, 'Energy systems, laws of thermodynamics and heat engines.'),
    (6, 'MBA201', 'Principles of Management', 5, 5, 3, 2, 'Planning, organizing, leading and controlling organizations.'),
    (7, 'MATH201', 'Linear Algebra', 6, NULL, 3, 2, 'Vector spaces, matrices, eigenvalues and applications.');

INSERT IGNORE INTO enrollments (id, student_id, course_id, academic_year, semester, status, enrolled_at) VALUES
    (1, 1, 1, '2025-26', 6, 'ENROLLED', '2025-08-01 09:00:00'),
    (2, 1, 2, '2025-26', 6, 'ENROLLED', '2025-08-01 09:00:00'),
    (3, 2, 1, '2025-26', 6, 'ENROLLED', '2025-08-01 09:00:00'),
    (4, 2, 2, '2025-26', 6, 'ENROLLED', '2025-08-01 09:00:00'),
    (5, 3, 3, '2025-26', 6, 'ENROLLED', '2025-08-01 09:00:00'),
    (6, 4, 4, '2025-26', 6, 'ENROLLED', '2025-08-01 09:00:00');

INSERT IGNORE INTO timetable_entries (id, course_id, faculty_id, day_of_week, start_time, end_time, room, semester, academic_year, section) VALUES
    (1, 1, 1, 'MONDAY', '09:00:00', '10:30:00', 'CSE-201', 6, '2025-26', 'A'),
    (2, 2, 1, 'TUESDAY', '11:00:00', '12:30:00', 'CSE-202', 6, '2025-26', 'A'),
    (3, 3, 2, 'WEDNESDAY', '09:00:00', '10:30:00', 'ISE-101', 6, '2025-26', 'A'),
    (4, 4, 3, 'THURSDAY', '14:00:00', '15:30:00', 'ECE-301', 6, '2025-26', 'A');

INSERT IGNORE INTO assignments (id, course_id, title, description, due_date, total_marks, created_by) VALUES
    (1, 1, 'Graph Traversal Assignment', 'Implement BFS and DFS and submit a short report.', '2026-12-10 23:59:00', 100, 1),
    (2, 2, 'Schema Design Exercise', 'Design a normalized schema for a university system.', '2026-12-15 23:59:00', 100, 1),
    (3, 3, 'Network Protocol Quiz', 'Compare TCP and UDP with practical examples.', '2026-12-12 23:59:00', 50, 2);

INSERT IGNORE INTO examinations (id, course_id, title, exam_type, exam_date, start_time, end_time, duration_minutes, total_marks, location) VALUES
    (1, 1, 'Mid Semester Examination', 'MIDSEM', '2026-10-12', '10:00:00', '11:30:00', 90, 100, 'Exam Hall A'),
    (2, 2, 'End Semester Examination', 'ENDSSEM', '2026-11-20', '09:00:00', '12:00:00', 180, 100, 'Exam Hall B');

INSERT IGNORE INTO announcements (id, title, content, category, target_role, published_at, active) VALUES
    (1, 'Semester Registration Open', 'Registration for the 2026-27 winter semester is now open.', 'ACADEMIC', 'STUDENT', '2026-11-20 09:00:00', TRUE),
    (2, 'Faculty Development Program', 'Faculty may register for the workshops scheduled next month.', 'EVENT', 'FACULTY', '2026-11-18 10:00:00', TRUE),
    (3, 'Library System Maintenance', 'The digital library catalog will be unavailable for two hours.', 'GENERAL', 'ALL', '2026-11-15 08:00:00', TRUE);

INSERT IGNORE INTO events (id, title, description, start_time, end_time, location, category, organizer, active) VALUES
    (1, 'GMU Tech Fest 2026', 'Annual technical festival with hackathons and exhibitions.', '2026-12-05 09:00:00', '2026-12-07 17:00:00', 'GMU Grounds', 'FEST', 'Student Council', TRUE),
    (2, 'Research Symposium', 'Faculty and student research presentations.', '2026-12-12 10:00:00', '2026-12-12 16:00:00', 'Main Auditorium', 'ACADEMIC', 'Research Cell', TRUE);

