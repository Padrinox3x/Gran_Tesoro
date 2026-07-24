package com.subastas.auction_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PujaResponse(

        Long id,

        Long subastaId,

        Long usuarioId,

        BigDecimal monto,

        LocalDateTime fechaPuja

) {
}