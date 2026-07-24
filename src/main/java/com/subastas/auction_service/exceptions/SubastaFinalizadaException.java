package com.subastas.auction_service.exceptions;

public class SubastaFinalizadaException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public SubastaFinalizadaException(String mensaje) {
        super(mensaje);
    }

    public SubastaFinalizadaException(Long subastaId) {
        super(
                "La subasta con ID "
                        + subastaId
                        + " ya finalizó"
        );
    }

    public SubastaFinalizadaException(
            String mensaje,
            Throwable causa
    ) {
        super(mensaje, causa);
    }
}