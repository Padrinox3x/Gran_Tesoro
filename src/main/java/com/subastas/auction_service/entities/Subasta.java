package com.subastas.auction_service.entities;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.subastas.auction_service.enums.EstadoSubasta;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "subastas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Subasta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "producto_id", nullable = false)
    private Long productoId;

    @Column(name = "vendedor_id", nullable = false)
    private Long vendedorId;

    @Column(
        name = "precio_inicial",
        nullable = false,
        precision = 12,
        scale = 2
    )
    private BigDecimal precioInicial;

    @Column(
        name = "precio_actual",
        nullable = false,
        precision = 12,
        scale = 2
    )
    private BigDecimal precioActual;

    @Column(
        name = "incremento_minimo",
        nullable = false,
        precision = 12,
        scale = 2
    )
    private BigDecimal incrementoMinimo;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDateTime fechaInicio;

    @Column(name = "fecha_cierre", nullable = false)
    private LocalDateTime fechaCierre;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoSubasta estado;

    @Column(name = "mejor_postor_id")
    private Long mejorPostorId;

    @Column(name = "puja_ganadora_id")
    private Long pujaGanadoraId;

    /**
     * Controla que dos procesos no modifiquen simultáneamente
     * la misma subasta usando la misma versión.
     */
    @Version
    private Long version;

    /**
     * Asigna valores iniciales antes de guardar la subasta.
     */
    @PrePersist
    public void asignarValoresIniciales() {

        if (precioActual == null) {
            precioActual = precioInicial;
        }

        if (estado == null) {
            LocalDateTime ahora = LocalDateTime.now();

            if (fechaInicio != null && fechaInicio.isAfter(ahora)) {
                estado = EstadoSubasta.PROGRAMADA;
            } else {
                estado = EstadoSubasta.ACTIVA;
            }
        }
    }
}