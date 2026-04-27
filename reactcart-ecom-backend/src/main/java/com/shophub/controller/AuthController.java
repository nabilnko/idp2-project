package com.shophub.controller;

import com.shophub.dto.LoginRequest;
import com.shophub.dto.RegisterRequest;
import com.shophub.dto.AuthResponse;
import com.shophub.dto.ForgotPasswordRequest;
import com.shophub.dto.ResetPasswordRequest;
import com.shophub.dto.ResendVerificationCodeRequest;
import com.shophub.dto.VerifyEmailRequest;
import com.shophub.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:3000")
public class AuthController {

    @Autowired
    private UserService userService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        try {
            AuthResponse response = userService.register(request);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            AuthResponse response = userService.login(request);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/verify-email")
    public ResponseEntity<?> verifyEmail(@RequestBody VerifyEmailRequest request) {
        try {
            if (request.getEmail() == null || request.getEmail().isBlank()) {
                return ResponseEntity.badRequest().body("Email is required");
            }
            if (request.getCode() == null || request.getCode().isBlank()) {
                return ResponseEntity.badRequest().body("Verification code is required");
            }

            userService.verifyEmailCode(request.getEmail().trim(), request.getCode().trim());
            return ResponseEntity.ok(Map.of("message", "Email verified successfully. You can now log in."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/resend-verification-code")
    public ResponseEntity<?> resendVerificationCode(@RequestBody ResendVerificationCodeRequest request) {
        try {
            if (request.getEmail() == null || request.getEmail().isBlank()) {
                return ResponseEntity.badRequest().body("Email is required");
            }

            userService.resendVerificationCode(request.getEmail().trim());
            return ResponseEntity.ok(Map.of("message", "If the email is registered, a verification code has been sent."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        try {
            if (request.getEmail() == null || request.getEmail().isBlank()) {
                return ResponseEntity.badRequest().body("Email is required");
            }

            userService.requestPasswordReset(request.getEmail().trim());
            return ResponseEntity.ok(Map.of("message", "If the email is registered, a reset code has been sent."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody ResetPasswordRequest request) {
        try {
            if (request.getEmail() == null || request.getEmail().isBlank()) {
                return ResponseEntity.badRequest().body("Email is required");
            }
            if (request.getCode() == null || request.getCode().isBlank()) {
                return ResponseEntity.badRequest().body("Reset code is required");
            }
            if (request.getNewPassword() == null || request.getNewPassword().length() < 6) {
                return ResponseEntity.badRequest().body("New password must be at least 6 characters");
            }

            userService.resetPasswordWithCode(
                    request.getEmail().trim(),
                    request.getCode().trim(),
                    request.getNewPassword()
            );

            return ResponseEntity.ok(Map.of("message", "Password reset successful. You can now log in."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
