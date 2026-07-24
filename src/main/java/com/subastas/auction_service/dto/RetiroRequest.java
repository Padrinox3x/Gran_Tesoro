package com.subastas.auction_service.dto;

import java.math.BigDecimal;

public class RetiroRequest {

    private BigDecimal cantidad;

    public RetiroRequest() {
    }

    public BigDecimal getCantidad() {
        return cantidad;
    }

    public void setCantidad(BigDecimal cantidad) {
        this.cantidad = cantidad;
    }
}