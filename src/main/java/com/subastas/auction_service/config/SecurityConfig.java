package com.subastas.auction_service.config;

import com.subastas.auction_service.security.JwtFilter;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    public SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session -> session
                .sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // ========================================
                // AUTENTICACIÓN
                // ========================================
                .requestMatchers(
                    "/auth/**",
                    "/login.html",
                    "/register.html"
                ).permitAll()

                // ========================================
                // ARCHIVOS ESTÁTICOS
                // ========================================
                .requestMatchers(
                    "/css/**",
                    "/js/**",
                    "/images/**",
                    "/favicon.ico",
                    "/error"
                ).permitAll()

                // ========================================
                // PÁGINAS GENERALES
                // ========================================
                .requestMatchers(
                    "/",
                    "/hola",
                    "/lobby.html",
                    "/cartera.html"
                ).permitAll()

                // ========================================
                // VISTAS HTML DE PRODUCTOS
                // ========================================
                .requestMatchers(
                    "/productos",
                    "/productos/**"
                ).permitAll()

                // ========================================
                // VISTAS HTML DE SUBASTAS
                // ========================================
                .requestMatchers(
                    "/subastas",
                    "/subastas/**"
                ).permitAll()

                // ========================================
                // VISTAS HTML DE PUJAS
                // ========================================
                .requestMatchers(
                    "/pujas",
                    "/pujas/**"
                ).permitAll()

                // ========================================
                // API PROTEGIDA CON JWT
                // ========================================
                .requestMatchers(
                    "/api/productos/**",
                    "/api/subastas/**",
                    "/api/pujas/**"
                ).authenticated()

                // Todas las rutas no declaradas requieren JWT
                .anyRequest().authenticated()
            )

            .formLogin(form -> form.disable())

            .httpBasic(basic -> basic.disable())

            .addFilterBefore(
                jwtFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}