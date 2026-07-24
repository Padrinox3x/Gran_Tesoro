package com.subastas.auction_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.subastas.auction_service.enums.EstadoSubasta;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SubastaResponse {

    private Long id;

    private Long productoId;

    private String productoNombre;

    private String productoDescripcion;

    private String productoImagenUrl;

    private Long vendedorId;

    private BigDecimal precioInicial;

    private BigDecimal precioActual;

    private BigDecimal incrementoMinimo;

    private LocalDateTime fechaInicio;

    private LocalDateTime fechaCierre;

    private EstadoSubasta estado;

    private Integer totalPujas;
}