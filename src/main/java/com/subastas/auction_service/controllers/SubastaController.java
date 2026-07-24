package com.subastas.auction_service.controllers;

import com.subastas.auction_service.dto.CrearSubastaRequest;
import com.subastas.auction_service.dto.SubastaResponse;
import com.subastas.auction_service.services.SubastaService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/subastas")
public class SubastaController {

    private final SubastaService subastaService;

    public SubastaController(SubastaService subastaService) {
        this.subastaService = subastaService;
    }

    /**
     * Crea una nueva publicación de subasta.
     *
     * POST /api/subastas
     */
    @PostMapping
    public ResponseEntity<SubastaResponse> crearSubasta(
            @RequestHeader("X-Usuario-Id") Long vendedorId,
            @Valid @RequestBody CrearSubastaRequest request
    ) {

        SubastaResponse subasta =
                subastaService.crearSubasta(
                        request,
                        vendedorId
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(subasta);
    }

    /**
     * Obtiene todas las subastas.
     *
     * GET /api/subastas
     */
    @GetMapping
    public ResponseEntity<List<SubastaResponse>> listarSubastas() {

        List<SubastaResponse> subastas =
                subastaService.listarSubastas();

        return ResponseEntity.ok(subastas);
    }

    /**
     * Obtiene una subasta por ID.
     *
     * GET /api/subastas/{subastaId}
     */
    @GetMapping("/{subastaId}")
    public ResponseEntity<SubastaResponse> obtenerSubasta(
            @PathVariable Long subastaId
    ) {

        SubastaResponse subasta =
                subastaService.obtenerSubasta(subastaId);

        return ResponseEntity.ok(subasta);
    }

    /**
     * Obtiene las subastas activas.
     *
     * GET /api/subastas/activas
     */
    @GetMapping("/activas")
    public ResponseEntity<List<SubastaResponse>> listarSubastasActivas() {

        List<SubastaResponse> subastas =
                subastaService.listarSubastasActivas();

        return ResponseEntity.ok(subastas);
    }

    /**
     * Obtiene las subastas creadas por el usuario.
     *
     * GET /api/subastas/mis-subastas
     */
    @GetMapping("/mis-subastas")
    public ResponseEntity<List<SubastaResponse>> listarMisSubastas(
            @RequestHeader("X-Usuario-Id") Long vendedorId
    ) {

        List<SubastaResponse> subastas =
                subastaService.listarPorVendedor(vendedorId);

        return ResponseEntity.ok(subastas);
    }

    /**
     * Cancela una subasta.
     *
     * PATCH /api/subastas/{subastaId}/cancelar
     */
    @PatchMapping("/{subastaId}/cancelar")
    public ResponseEntity<SubastaResponse> cancelarSubasta(
            @PathVariable Long subastaId,
            @RequestHeader("X-Usuario-Id") Long vendedorId
    ) {

        SubastaResponse subasta =
                subastaService.cancelarSubasta(
                        subastaId,
                        vendedorId
                );

        return ResponseEntity.ok(subasta);
    }
}