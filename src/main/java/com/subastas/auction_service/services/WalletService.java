package com.subastas.auction_service.services;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.subastas.auction_service.dto.SaldoResponse;
import com.subastas.auction_service.entities.User;
import com.subastas.auction_service.entities.WalletMovement;
import com.subastas.auction_service.enums.TipoMovimiento;
import com.subastas.auction_service.repositories.UserRepository;
import com.subastas.auction_service.repositories.WalletMovementRepository;

@Service
public class WalletService {

    private final UserRepository repository;
    private final WalletMovementRepository movementRepository;

    public WalletService(
            UserRepository repository,
            WalletMovementRepository movementRepository) {

        this.repository = repository;
        this.movementRepository = movementRepository;
    }

    // ==========================================
    // OBTENER USUARIO
    // ==========================================
    private User obtenerUsuario(String username) {

        return repository.findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("Usuario no encontrado"));

    }

    // ==========================================
    // CONSULTAR SALDO
    // ==========================================
    public SaldoResponse consultarSaldoPorUsername(String username) {

        User usuario = obtenerUsuario(username);

        return new SaldoResponse(
                usuario.getUsername(),
                usuario.getSaldo(),
                "Saldo consultado correctamente");
    }

    // ==========================================
    // DEPOSITAR
    // ==========================================
    public SaldoResponse depositarPorUsername(
            String username,
            BigDecimal cantidad) {

        if (cantidad == null || cantidad.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("La cantidad debe ser mayor que cero.");
        }

        User usuario = obtenerUsuario(username);

        BigDecimal saldoAnterior = usuario.getSaldo();
        BigDecimal saldoNuevo = saldoAnterior.add(cantidad);

        usuario.setSaldo(saldoNuevo);
        repository.save(usuario);

        WalletMovement movimiento = WalletMovement.builder()
                .usuario(usuario)
                .tipo(TipoMovimiento.DEPOSITO)
                .cantidad(cantidad)
                .saldoAnterior(saldoAnterior)
                .saldoNuevo(saldoNuevo)
                .descripcion("Depósito a la cartera virtual")
                .fecha(LocalDateTime.now())
                .build();

        movementRepository.save(movimiento);

        return new SaldoResponse(
                usuario.getUsername(),
                saldoNuevo,
                "Depósito realizado correctamente");
    }

    // ==========================================
    // RETIRAR
    // ==========================================
    public SaldoResponse retirarPorUsername(
            String username,
            BigDecimal cantidad) {

        if (cantidad == null || cantidad.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("La cantidad debe ser mayor que cero.");
        }

        User usuario = obtenerUsuario(username);

        BigDecimal saldoAnterior = usuario.getSaldo();

        if (saldoAnterior.compareTo(cantidad) < 0) {
            throw new RuntimeException("Saldo insuficiente.");
        }

        BigDecimal saldoNuevo = saldoAnterior.subtract(cantidad);

        usuario.setSaldo(saldoNuevo);
        repository.save(usuario);

        WalletMovement movimiento = WalletMovement.builder()
                .usuario(usuario)
                .tipo(TipoMovimiento.RETIRO)
                .cantidad(cantidad)
                .saldoAnterior(saldoAnterior)
                .saldoNuevo(saldoNuevo)
                .descripcion("Retiro de la cartera virtual")
                .fecha(LocalDateTime.now())
                .build();

        movementRepository.save(movimiento);

        return new SaldoResponse(
                usuario.getUsername(),
                saldoNuevo,
                "Retiro realizado correctamente");
    }

    // ==========================================
    // HISTORIAL
    // ==========================================
    public List<WalletMovement> obtenerHistorialPorUsername(String username) {

        User usuario = obtenerUsuario(username);

        return movementRepository.findByUsuarioIdOrderByFechaDesc(usuario.getId());
    }

}