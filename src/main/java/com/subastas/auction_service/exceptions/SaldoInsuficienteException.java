package com.subastas.auction_service.exceptions;

import java.math.BigDecimal;

public class SaldoInsuficienteException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public SaldoInsuficienteException(String mensaje) {
        super(mensaje);
    }

    public SaldoInsuficienteException(
            BigDecimal saldoDisponible,
            BigDecimal montoRequerido
    ) {
        super(
                "Saldo insuficiente. Saldo disponible: $"
                        + saldoDisponible
                        + ", monto requerido: $"
                        + montoRequerido
        );
    }

    public SaldoInsuficienteException(
            String mensaje,
            Throwable causa
    ) {
        super(mensaje, causa);
    }
}