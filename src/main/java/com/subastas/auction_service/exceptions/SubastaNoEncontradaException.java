package com.subastas.auction_service.exceptions;

public class SubastaNoEncontradaException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public SubastaNoEncontradaException(String mensaje) {
        super(mensaje);
    }

    public SubastaNoEncontradaException(Long subastaId) {
        super("No se encontró la subasta con ID: " + subastaId);
    }

    public SubastaNoEncontradaException(
            String mensaje,
            Throwable causa
    ) {
        super(mensaje, causa);
    }
}