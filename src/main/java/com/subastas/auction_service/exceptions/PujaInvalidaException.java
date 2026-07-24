package com.subastas.auction_service.exceptions;

public class PujaInvalidaException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public PujaInvalidaException(String mensaje) {
        super(mensaje);
    }

    public PujaInvalidaException(
            String mensaje,
            Throwable causa
    ) {
        super(mensaje, causa);
    }
}