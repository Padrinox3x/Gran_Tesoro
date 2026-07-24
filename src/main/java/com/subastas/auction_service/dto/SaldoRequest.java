package com.subastas.auction_service.dto;

import java.math.BigDecimal;

public class SaldoRequest {

    private BigDecimal cantidad;

    public SaldoRequest() {
    }

    public BigDecimal getCantidad() {
        return cantidad;
    }

    public void setCantidad(BigDecimal cantidad) {
        this.cantidad = cantidad;
    }
}