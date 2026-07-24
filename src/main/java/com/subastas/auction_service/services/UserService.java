package com.subastas.auction_service.services;

import java.math.BigDecimal;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.subastas.auction_service.entities.User;
import com.subastas.auction_service.repositories.UserRepository;

@Service
public class UserService {

    private final UserRepository repository;
    private final PasswordEncoder encoder;

    public UserService(
            UserRepository repository,
            PasswordEncoder encoder
    ) {
        this.repository = repository;
        this.encoder = encoder;
    }

    public User registrar(User user) {

        if (user == null) {
            throw new IllegalArgumentException(
                    "Los datos del usuario son obligatorios"
            );
        }

        if (user.getUsername() == null
                || user.getUsername().isBlank()) {

            throw new IllegalArgumentException(
                    "El nombre de usuario es obligatorio"
            );
        }

        if (user.getEmail() == null
                || user.getEmail().isBlank()) {

            throw new IllegalArgumentException(
                    "El correo electrónico es obligatorio"
            );
        }

        if (user.getPassword() == null
                || user.getPassword().isBlank()) {

            throw new IllegalArgumentException(
                    "La contraseña es obligatoria"
            );
        }

        String username = user.getUsername().trim();
        String email = user.getEmail().trim().toLowerCase();

        if (repository.existsByUsername(username)) {
            throw new IllegalArgumentException(
                    "El nombre de usuario ya está registrado"
            );
        }

        if (repository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "El correo electrónico ya está registrado"
            );
        }

        user.setUsername(username);
        user.setEmail(email);

        user.setPassword(
                encoder.encode(user.getPassword())
        );

        user.setRole("USER");
        user.setSaldo(BigDecimal.ZERO);

        return repository.save(user);
    }

    public User login(
            String username,
            String password
    ) {

        User usuario = repository
                .findByUsername(username)
                .orElse(null);

        if (usuario == null) {
            return null;
        }

        if (!encoder.matches(
                password,
                usuario.getPassword()
        )) {
            return null;
        }

        return usuario;
    }
}