package com.subastas.auction_service.dto;

import com.subastas.auction_service.enums.EstadoProducto;

import java.time.LocalDateTime;

public record ProductoResponse(

        Long id,

        Long propietarioId,

        String nombre,

        String descripcion,

        String imagenUrl,

        Integer cantidadDisponible,

        EstadoProducto estado,

        LocalDateTime fechaRegistro

) {
}