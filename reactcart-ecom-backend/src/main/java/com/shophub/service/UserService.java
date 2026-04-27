package com.shophub.service;

import com.shophub.dto.LoginRequest;
import com.shophub.dto.RegisterRequest;
import com.shophub.dto.AuthResponse;
import com.shophub.model.User;
import com.shophub.repository.UserRepository;
import com.shophub.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserService {

    private static final int EMAIL_VERIFICATION_EXPIRY_MINUTES = 15;
    private static final int RESET_CODE_EXPIRY_MINUTES = 10;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:no-reply@shophub.local}")
    private String fromEmail;

    public AuthResponse register(RegisterRequest request) {
        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }

        // Create new user
        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole() != null ? request.getRole() : "customer");
        user.setEmailVerified(false);
        user.setEmailVerificationCode(generateResetCode());
        user.setEmailVerificationExpiresAt(LocalDateTime.now().plusMinutes(EMAIL_VERIFICATION_EXPIRY_MINUTES));

        user = userRepository.save(user);

        sendEmailVerificationCode(user);

        return new AuthResponse(null, user.getId(), user.getName(),
                user.getEmail(), user.getRole());
    }
    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }


    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid email or password"));

        // Verify password - this is the critical part
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid email or password");
        }

        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new RuntimeException("Please verify your email before logging in");
        }

        // Generate JWT token
        String token = jwtTokenProvider.generateToken(user.getEmail());

        return new AuthResponse(token, user.getId(), user.getName(),
                user.getEmail(), user.getRole());
    }

    public void verifyEmailCode(String email, String code) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Invalid email or verification code"));

        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            return;
        }

        if (user.getEmailVerificationCode() == null || user.getEmailVerificationExpiresAt() == null) {
            throw new RuntimeException("Verification code has expired or is invalid");
        }

        if (!user.getEmailVerificationCode().equals(code.trim())) {
            throw new RuntimeException("Invalid email or verification code");
        }

        if (LocalDateTime.now().isAfter(user.getEmailVerificationExpiresAt())) {
            throw new RuntimeException("Verification code has expired");
        }

        user.setEmailVerified(true);
        user.setEmailVerificationCode(null);
        user.setEmailVerificationExpiresAt(null);
        userRepository.save(user);
    }

    public void resendVerificationCode(String email) {
        Optional<User> optionalUser = userRepository.findByEmail(email);

        if (optionalUser.isEmpty()) {
            return;
        }

        User user = optionalUser.get();
        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            return;
        }

        user.setEmailVerificationCode(generateResetCode());
        user.setEmailVerificationExpiresAt(LocalDateTime.now().plusMinutes(EMAIL_VERIFICATION_EXPIRY_MINUTES));
        userRepository.save(user);

        sendEmailVerificationCode(user);
    }

    public void requestPasswordReset(String email) {
        Optional<User> optionalUser = userRepository.findByEmail(email);

        if (optionalUser.isEmpty()) {
            return;
        }

        User user = optionalUser.get();
        String code = generateResetCode();

        user.setPasswordResetCode(code);
        user.setPasswordResetExpiresAt(LocalDateTime.now().plusMinutes(RESET_CODE_EXPIRY_MINUTES));
        userRepository.save(user);

        sendResetCodeEmail(user.getEmail(), user.getName(), code);
    }

    public void resetPasswordWithCode(String email, String code, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Invalid email or reset code"));

        if (user.getPasswordResetCode() == null || user.getPasswordResetExpiresAt() == null) {
            throw new RuntimeException("Reset code has expired or is invalid");
        }

        if (!user.getPasswordResetCode().equals(code.trim())) {
            throw new RuntimeException("Invalid email or reset code");
        }

        if (LocalDateTime.now().isAfter(user.getPasswordResetExpiresAt())) {
            throw new RuntimeException("Reset code has expired");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setPasswordResetCode(null);
        user.setPasswordResetExpiresAt(null);
        userRepository.save(user);
    }

    private String generateResetCode() {
        int value = 100000 + SECURE_RANDOM.nextInt(900000);
        return String.valueOf(value);
    }

    private void sendResetCodeEmail(String toEmail, String name, String code) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Your KiaRa Lifestyle Password Reset Code");
            message.setText(buildResetEmailBody(name, code));
            mailSender.send(message);
        } catch (Exception ex) {
            throw new RuntimeException("Unable to send reset code email. Please try again later.");
        }
    }

    private void sendEmailVerificationCode(User user) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(user.getEmail());
            message.setSubject("Verify Your KiaRa Lifestyle Account");
            message.setText(buildVerificationEmailBody(user.getName(), user.getEmailVerificationCode()));
            mailSender.send(message);
        } catch (Exception ex) {
            throw new RuntimeException("Unable to send verification email. Please try again later.");
        }
    }

    private String buildResetEmailBody(String name, String code) {
        String displayName = (name == null || name.isBlank()) ? "Customer" : name;
        return "Hello " + displayName + ",\n\n"
                + "We received a request to reset your password.\n"
                + "Use this 6-digit code to continue:\n\n"
                + code + "\n\n"
                + "This code will expire in " + RESET_CODE_EXPIRY_MINUTES + " minutes.\n"
                + "If you did not request this, you can ignore this email.\n\n"
                + "KiaRa Lifestyle";
    }

    private String buildVerificationEmailBody(String name, String code) {
        String displayName = (name == null || name.isBlank()) ? "Customer" : name;
        return "Hello " + displayName + ",\n\n"
                + "Welcome to KiaRa Lifestyle.\n"
                + "Use this 6-digit code to verify and activate your account:\n\n"
                + code + "\n\n"
                + "This code will expire in " + EMAIL_VERIFICATION_EXPIRY_MINUTES + " minutes.\n"
                + "If you did not create this account, please ignore this email.\n\n"
                + "KiaRa Lifestyle";
    }


}
