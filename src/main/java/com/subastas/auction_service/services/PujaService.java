package com.subastas.auction_service.services;

import com.subastas.auction_service.dto.CrearPujaRequest;
import com.subastas.auction_service.dto.PujaResponse;
import com.subastas.auction_service.enums.EstadoSubasta;
import com.subastas.auction_service.entities.Puja;
import com.subastas.auction_service.entities.Subasta;
import com.subastas.auction_service.repositories.PujaRepository;
import com.subastas.auction_service.repositories.SubastaRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PujaService {

    private final PujaRepository pujaRepository;
    private final SubastaRepository subastaRepository;

    public PujaService(
            PujaRepository pujaRepository,
            SubastaRepository subastaRepository
    ) {
        this.pujaRepository = pujaRepository;
        this.subastaRepository = subastaRepository;
    }

    /**
     * Registra una nueva puja.
     *
     * La subasta se obtiene utilizando un bloqueo pesimista
     * para evitar pujas simultáneas sobre el mismo precio.
     */
    @Transactional
    public PujaResponse crearPuja(
            Long subastaId,
            Long usuarioId,
            CrearPujaRequest request
    ) {

        if (usuarioId == null) {
            throw new IllegalArgumentException(
                    "El usuario que realiza la puja es obligatorio"
            );
        }

        Subasta subasta = subastaRepository
                .buscarPorIdConBloqueo(subastaId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "No se encontró la subasta con ID: "
                                        + subastaId
                        )
                );

        LocalDateTime ahora = LocalDateTime.now();

        if (subasta.getEstado() != EstadoSubasta.ACTIVA) {
            throw new IllegalStateException(
                    "La subasta no está activa"
            );
        }

        if (ahora.isBefore(subasta.getFechaInicio())) {
            throw new IllegalStateException(
                    "La subasta todavía no ha comenzado"
            );
        }

        if (!ahora.isBefore(subasta.getFechaCierre())) {
            throw new IllegalStateException(
                    "La subasta ya finalizó"
            );
        }

        if (subasta.getVendedorId().equals(usuarioId)) {
            throw new IllegalStateException(
                    "El vendedor no puede pujar en su propia subasta"
            );
        }

        BigDecimal precioActual = subasta.getPrecioActual();

        if (precioActual == null) {
            precioActual = subasta.getPrecioInicial();
        }

        BigDecimal pujaMinima = precioActual.add(
                subasta.getIncrementoMinimo()
        );

        if (request.getMonto().compareTo(pujaMinima) < 0) {
            throw new IllegalArgumentException(
                    "La puja mínima permitida es: $" + pujaMinima
            );
        }

        /*
         * Aquí debe validarse el saldo disponible del usuario
         * mediante el servicio de cartera.
         *
         * Ejemplo:
         *
         * carteraService.validarSaldo(usuarioId, request.monto());
         * carteraService.retenerSaldo(usuarioId, request.monto());
         *
         * También deberá liberarse el saldo retenido del
         * mejor postor anterior.
         */

        Puja puja = new Puja();

        puja.setSubastaId(subastaId);
        puja.setUsuarioId(usuarioId);
        puja.setMonto(request.getMonto());
        puja.setFechaPuja(ahora);

        Puja pujaGuardada = pujaRepository.save(puja);

        subasta.setPrecioActual(request.getMonto());
        subasta.setMejorPostorId(usuarioId);
        subasta.setPujaGanadoraId(pujaGuardada.getId());

        subastaRepository.save(subasta);

        return convertirAResponse(pujaGuardada);
    }

    /**
     * Obtiene el historial de pujas de una subasta.
     */
    @Transactional(readOnly = true)
    public List<PujaResponse> obtenerHistorial(
            Long subastaId
    ) {

        if (!subastaRepository.existsById(subastaId)) {
            throw new EntityNotFoundException(
                    "No se encontró la subasta con ID: "
                            + subastaId
            );
        }

        return pujaRepository
                .findBySubastaIdOrderByFechaPujaDesc(subastaId)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Obtiene las pujas realizadas por un usuario.
     */
    @Transactional(readOnly = true)
    public List<PujaResponse> obtenerPujasDelUsuario(
            Long usuarioId
    ) {

        return pujaRepository
                .findByUsuarioIdOrderByFechaPujaDesc(usuarioId)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Obtiene las pujas realizadas por un usuario
     * dentro de una subasta.
     */
    @Transactional(readOnly = true)
    public List<PujaResponse> obtenerPujasDelUsuarioEnSubasta(
            Long subastaId,
            Long usuarioId
    ) {

        return pujaRepository
                .findBySubastaIdAndUsuarioIdOrderByFechaPujaDesc(
                        subastaId,
                        usuarioId
                )
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    private PujaResponse convertirAResponse(Puja puja) {

        return new PujaResponse(
                puja.getId(),
                puja.getSubastaId(),
                puja.getUsuarioId(),
                puja.getMonto(),
                puja.getFechaPuja()
        );
    }
}