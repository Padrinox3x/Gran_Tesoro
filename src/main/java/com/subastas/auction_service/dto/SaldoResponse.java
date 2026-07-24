package com.subastas.auction_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SaldoResponse {

    private String username;
    private BigDecimal saldo;
    private String mensaje;

}