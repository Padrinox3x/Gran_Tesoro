package com.subastas.auction_service.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.subastas.auction_service.dto.LoginRequest;
import com.subastas.auction_service.dto.LoginResponse;
import com.subastas.auction_service.dto.RegisterRequest;
import com.subastas.auction_service.entities.User;
import com.subastas.auction_service.security.JwtUtil;
import com.subastas.auction_service.services.UserService;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final UserService service;
    private final JwtUtil jwtUtil;

    public AuthController(
            UserService service,
            JwtUtil jwtUtil
    ) {
        this.service = service;
        this.jwtUtil = jwtUtil;
    }

    // ==========================================
    // REGISTRO
    // ==========================================

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody RegisterRequest request
    ) {

        if (request.getUsername() == null
                || request.getUsername().isBlank()) {

            return ResponseEntity
                    .badRequest()
                    .body("El nombre de usuario es obligatorio");
        }

        if (request.getEmail() == null
                || request.getEmail().isBlank()) {

            return ResponseEntity
                    .badRequest()
                    .body("El correo electrónico es obligatorio");
        }

        if (request.getPassword() == null
                || request.getPassword().isBlank()) {

            return ResponseEntity
                    .badRequest()
                    .body("La contraseña es obligatoria");
        }

        try {

            User nuevoUsuario = new User();

            nuevoUsuario.setUsername(
                    request.getUsername().trim()
            );

            nuevoUsuario.setEmail(
                    request.getEmail().trim().toLowerCase()
            );

            nuevoUsuario.setPassword(
                    request.getPassword()
            );

            User usuarioGuardado =
                    service.registrar(nuevoUsuario);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(usuarioGuardado);

        } catch (IllegalArgumentException error) {

            return ResponseEntity
                    .badRequest()
                    .body(error.getMessage());

        } catch (Exception error) {

            error.printStackTrace();

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("No se pudo registrar el usuario");
        }
    }

    // ==========================================
    // LOGIN
    // ==========================================

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @RequestBody LoginRequest request
    ) {

        if (request.getUsername() == null
                || request.getUsername().isBlank()
                || request.getPassword() == null
                || request.getPassword().isBlank()) {

            LoginResponse respuesta = new LoginResponse(
                    false,
                    "El usuario y la contraseña son obligatorios",
                    null,
                    null,
                    null,
                    null
            );

            return ResponseEntity
                    .badRequest()
                    .body(respuesta);
        }

        User usuario = service.login(
                request.getUsername().trim(),
                request.getPassword()
        );

        if (usuario == null) {

            LoginResponse respuesta = new LoginResponse(
                    false,
                    "Usuario o contraseña incorrectos",
                    null,
                    null,
                    null,
                    null
            );

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(respuesta);
        }

        String token = jwtUtil.generarToken(
                usuario.getUsername()
        );

        LoginResponse respuesta = new LoginResponse(
                true,
                "Login correcto",
                token,
                usuario.getId(),
                usuario.getUsername(),
                String.valueOf(usuario.getRole())
        );

        return ResponseEntity.ok(respuesta);
    }
}