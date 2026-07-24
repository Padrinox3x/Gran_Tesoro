package com.subastas.auction_service.entities;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.subastas.auction_service.enums.TipoMovimiento;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "wallet_movimientos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WalletMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Usuario propietario del movimiento
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    private User usuario;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TipoMovimiento tipo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal cantidad;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal saldoAnterior;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal saldoNuevo;

    @Column(length = 250)
    private String descripcion;

    @Column(nullable = false)
    private LocalDateTime fecha;
}