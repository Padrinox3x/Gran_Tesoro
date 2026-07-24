package com.subastas.auction_service.dto;

import java.math.BigDecimal;

public class CrearPujaRequest {

    private Long subastaId;
    private Long usuarioId;
    private BigDecimal monto;

    public CrearPujaRequest() {
    }

    public Long getSubastaId() {
        return subastaId;
    }

    public void setSubastaId(Long subastaId) {
        this.subastaId = subastaId;
    }

    public Long getUsuarioId() {
        return usuarioId;
    }

    public void setUsuarioId(Long usuarioId) {
        this.usuarioId = usuarioId;
    }

    public BigDecimal getMonto() {
        return monto;
    }

    public void setMonto(BigDecimal monto) {
        this.monto = monto;
    }
}