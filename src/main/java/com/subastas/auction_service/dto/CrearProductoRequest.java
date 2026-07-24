package com.subastas.auction_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CrearProductoRequest(

        @NotBlank(message = "El nombre del producto es obligatorio")
        @Size(
                min = 3,
                max = 100,
                message = "El nombre debe tener entre 3 y 100 caracteres"
        )
        String nombre,

        @NotBlank(message = "La descripción es obligatoria")
        @Size(
                min = 10,
                max = 1000,
                message = "La descripción debe tener entre 10 y 1000 caracteres"
        )
        String descripcion,

        @Size(
                max = 500,
                message = "La URL de la imagen no puede superar los 500 caracteres"
        )
        String imagenUrl,

        @NotNull(message = "La cantidad disponible es obligatoria")
        @Positive(message = "La cantidad disponible debe ser mayor que cero")
        Integer cantidadDisponible

) {
}