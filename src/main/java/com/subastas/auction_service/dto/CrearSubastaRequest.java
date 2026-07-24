package com.subastas.auction_service.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CrearSubastaRequest(

        @NotNull(message = "El identificador del producto es obligatorio")
        Long productoId,

        @NotNull(message = "El precio inicial es obligatorio")
        @DecimalMin(
                value = "0.01",
                inclusive = true,
                message = "El precio inicial debe ser mayor que cero"
        )
        BigDecimal precioInicial,

        @NotNull(message = "El incremento mínimo es obligatorio")
        @DecimalMin(
                value = "0.01",
                inclusive = true,
                message = "El incremento mínimo debe ser mayor que cero"
        )
        BigDecimal incrementoMinimo,

        @NotNull(message = "La fecha de inicio es obligatoria")
        @FutureOrPresent(
                message = "La fecha de inicio debe ser actual o futura"
        )
        LocalDateTime fechaInicio,

        @NotNull(message = "La fecha de cierre es obligatoria")
        @Future(message = "La fecha de cierre debe ser futura")
        LocalDateTime fechaCierre

) {

    /*
     * Valida que la fecha de cierre ocurra después
     * de la fecha de inicio.
     */
    @AssertTrue(
            message = "La fecha de cierre debe ser posterior a la fecha de inicio"
    )
    public boolean isRangoFechasValido() {

        if (fechaInicio == null || fechaCierre == null) {
            return true;
        }

        return fechaCierre.isAfter(fechaInicio);
    }
}