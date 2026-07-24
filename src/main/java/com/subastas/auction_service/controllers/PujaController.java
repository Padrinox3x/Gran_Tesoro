package com.subastas.auction_service.controllers;

import com.subastas.auction_service.dto.CrearPujaRequest;
import com.subastas.auction_service.dto.PujaResponse;
import com.subastas.auction_service.services.PujaService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PujaController {

    private final PujaService pujaService;

    public PujaController(PujaService pujaService) {
        this.pujaService = pujaService;
    }

    /**
     * Registra una puja en una subasta.
     *
     * POST /api/subastas/{subastaId}/pujas
     */
    @PostMapping("/subastas/{subastaId}/pujas")
    public ResponseEntity<PujaResponse> crearPuja(
            @PathVariable Long subastaId,
            @RequestHeader("X-Usuario-Id") Long usuarioId,
            @Valid @RequestBody CrearPujaRequest request
    ) {

        PujaResponse puja =
                pujaService.crearPuja(
                        subastaId,
                        usuarioId,
                        request
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(puja);
    }

    /**
     * Obtiene el historial de pujas de una subasta.
     *
     * GET /api/subastas/{subastaId}/pujas
     */
    @GetMapping("/subastas/{subastaId}/pujas")
    public ResponseEntity<List<PujaResponse>> obtenerHistorial(
            @PathVariable Long subastaId
    ) {

        List<PujaResponse> pujas =
                pujaService.obtenerHistorial(subastaId);

        return ResponseEntity.ok(pujas);
    }

    /**
     * Obtiene todas las pujas realizadas por el usuario.
     *
     * GET /api/pujas/mis-pujas
     */
    @GetMapping("/pujas/mis-pujas")
    public ResponseEntity<List<PujaResponse>> obtenerMisPujas(
            @RequestHeader("X-Usuario-Id") Long usuarioId
    ) {

        List<PujaResponse> pujas =
                pujaService.obtenerPujasDelUsuario(usuarioId);

        return ResponseEntity.ok(pujas);
    }

    /**
     * Obtiene las pujas realizadas por el usuario
     * dentro de una subasta específica.
     *
     * GET /api/subastas/{subastaId}/pujas/mis-pujas
     */
    @GetMapping("/subastas/{subastaId}/pujas/mis-pujas")
    public ResponseEntity<List<PujaResponse>>
    obtenerMisPujasEnSubasta(
            @PathVariable Long subastaId,
            @RequestHeader("X-Usuario-Id") Long usuarioId
    ) {

        List<PujaResponse> pujas =
                pujaService.obtenerPujasDelUsuarioEnSubasta(
                        subastaId,
                        usuarioId
                );

        return ResponseEntity.ok(pujas);
    }
}