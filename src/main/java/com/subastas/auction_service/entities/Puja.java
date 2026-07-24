package com.subastas.auction_service.entities;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "pujas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Puja {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "subasta_id", nullable = false)
    private Long subastaId;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(
        nullable = false,
        precision = 12,
        scale = 2
    )
    private BigDecimal monto;

    @Column(
        name = "fecha_puja",
        nullable = false,
        updatable = false
    )
    private LocalDateTime fechaPuja;

    @PrePersist
    public void asignarFechaPuja() {
        if (fechaPuja == null) {
            fechaPuja = LocalDateTime.now();
        }
    }
}