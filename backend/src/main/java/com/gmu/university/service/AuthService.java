package com.gmu.university.service;

import com.gmu.university.dto.AuthDtos;
import com.gmu.university.entity.User;
import com.gmu.university.exception.BadRequestException;
import com.gmu.university.exception.ResourceNotFoundException;
import com.gmu.university.repository.FacultyRepository;
import com.gmu.university.repository.StudentRepository;
import com.gmu.university.repository.UserRepository;
import com.gmu.university.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final JwtService jwtService;

    public AuthService(
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public AuthDtos.LoginResponse login(AuthDtos.LoginRequest request) {
        String email = resolveEmail(request);
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.getPassword()));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("No account found for " + email));
        UserDetails userDetails = org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(user.getPasswordHash())
                .disabled(!user.isEnabled())
                .authorities("ROLE_" + user.getRole().name())
                .build();

        String token = jwtService.generateToken(userDetails);
        return new AuthDtos.LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationMs(),
                toUserDto(user));
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserDto getCurrentUser(String email) {
        User user = userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("No account found for " + email));
        return toUserDto(user);
    }

    /**
     * Resolves the login identifier (email, student USN, or faculty employee ID)
     * to the account email used by the authentication provider. Never logs the
     * identifier or password. Falls back to the raw value when no mapping exists
     * so the provider returns a standard invalid-credentials error.
     */
    private String resolveEmail(AuthDtos.LoginRequest request) {
        String identifier = StringUtils.hasText(request.getIdentifier())
                ? request.getIdentifier()
                : request.getEmail();
        if (!StringUtils.hasText(identifier)) {
            throw new BadRequestException("Email, USN or employee ID is required");
        }

        String value = identifier.trim();
        if (value.contains("@")) {
            return value.toLowerCase();
        }

        return studentRepository.findByUsnIgnoreCase(value)
                .map(student -> student.getEmail().toLowerCase())
                .or(() -> facultyRepository.findByEmployeeIdIgnoreCase(value)
                        .map(faculty -> faculty.getEmail().toLowerCase()))
                .orElse(value.toLowerCase());
    }

    private AuthDtos.UserDto toUserDto(User user) {
        AuthDtos.UserDto dto = new AuthDtos.UserDto(
                user.getId(),
                user.getEmail(),
                user.getRole().name().toLowerCase(),
                user.getFullName());

        studentRepository.findByEmailIgnoreCase(user.getEmail()).ifPresent(student -> {
            dto.setStudentId(student.getId());
            dto.setUsn(student.getUsn());
            dto.setSemester(student.getSemester());
            if (student.getDepartment() != null) {
                dto.setDepartment(student.getDepartment().getName());
            }
        });

        facultyRepository.findByEmailIgnoreCase(user.getEmail()).ifPresent(faculty -> {
            dto.setFacultyId(faculty.getId());
            dto.setEmployeeId(faculty.getEmployeeId());
            dto.setDesignation(faculty.getDesignation());
            if (faculty.getDepartment() != null) {
                dto.setDepartment(faculty.getDepartment().getName());
            }
        });

        return dto;
    }
}

