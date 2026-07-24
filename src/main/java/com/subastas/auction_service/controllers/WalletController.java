package com.subastas.auction_service.controllers;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.subastas.auction_service.dto.RetiroRequest;
import com.subastas.auction_service.dto.SaldoRequest;
import com.subastas.auction_service.dto.SaldoResponse;
import com.subastas.auction_service.entities.WalletMovement;
import com.subastas.auction_service.services.WalletService;

@RestController
@RequestMapping("/wallet")
@CrossOrigin(origins = "*")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    //=========================================
    // CONSULTAR SALDO
    //=========================================
    @GetMapping("/saldo")
    public SaldoResponse consultarSaldo(Authentication auth) {

        if (auth == null) {
            throw new RuntimeException("Usuario no autenticado");
        }

        return walletService.consultarSaldoPorUsername(auth.getName());
    }

    //=========================================
    // DEPOSITAR
    //=========================================
    @PostMapping("/depositar")
    public SaldoResponse depositar(
            Authentication auth,
            @RequestBody SaldoRequest request) {

        if (auth == null) {
            throw new RuntimeException("Usuario no autenticado");
        }

        return walletService.depositarPorUsername(
                auth.getName(),
                request.getCantidad());
    }

    //=========================================
    // RETIRAR
    //=========================================
    @PostMapping("/retirar")
    public SaldoResponse retirar(
            Authentication auth,
            @RequestBody RetiroRequest request) {

        if (auth == null) {
            throw new RuntimeException("Usuario no autenticado");
        }

        return walletService.retirarPorUsername(
                auth.getName(),
                request.getCantidad());
    }

    //=========================================
    // HISTORIAL
    //=========================================
    @GetMapping("/historial")
    public List<WalletMovement> historial(Authentication auth) {

        if (auth == null) {
            throw new RuntimeException("Usuario no autenticado");
        }

        return walletService.obtenerHistorialPorUsername(auth.getName());
    }

}