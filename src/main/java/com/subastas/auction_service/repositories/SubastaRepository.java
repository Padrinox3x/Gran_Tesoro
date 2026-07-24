package com.subastas.auction_service.repositories;

import com.subastas.auction_service.enums.EstadoSubasta;
import com.subastas.auction_service.entities.Subasta;
import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SubastaRepository extends JpaRepository<Subasta, Long> {

    // Buscar subastas por estado
    List<Subasta> findByEstado(EstadoSubasta estado);

    // Buscar las subastas publicadas por un vendedor
    List<Subasta> findByVendedorId(Long vendedorId);

    // Buscar subastas de un vendedor por estado
    List<Subasta> findByVendedorIdAndEstado(
            Long vendedorId,
            EstadoSubasta estado
    );

    // Buscar la subasta relacionada con un producto
    Optional<Subasta> findByProductoId(Long productoId);

    // Comprobar si un producto ya está asociado con una subasta
    boolean existsByProductoId(Long productoId);

    /*
     * Bloquea temporalmente la fila de la subasta mientras se procesa
     * una puja. Evita que dos usuarios actualicen el precio al mismo tiempo.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT s
        FROM Subasta s
        WHERE s.id = :subastaId
    """)
    Optional<Subasta> buscarPorIdConBloqueo(
            @Param("subastaId") Long subastaId
    );

    /*
     * Busca las subastas activas cuya fecha de cierre ya pasó.
     */
    @Query("""
        SELECT s
        FROM Subasta s
        WHERE s.estado = :estado
          AND s.fechaCierre <= :fechaActual
    """)
    List<Subasta> buscarSubastasVencidas(
            @Param("estado") EstadoSubasta estado,
            @Param("fechaActual") LocalDateTime fechaActual
    );

    /*
     * Busca subastas programadas cuya fecha de inicio ya llegó.
     */
    @Query("""
        SELECT s
        FROM Subasta s
        WHERE s.estado = :estado
          AND s.fechaInicio <= :fechaActual
          AND s.fechaCierre > :fechaActual
    """)
    List<Subasta> buscarSubastasPorActivar(
            @Param("estado") EstadoSubasta estado,
            @Param("fechaActual") LocalDateTime fechaActual
    );

    /*
     * Busca subastas activas ordenadas por su fecha de cierre.
     */
    List<Subasta> findByEstadoOrderByFechaCierreAsc(
            EstadoSubasta estado
    );

    /*
     * Buscar las subastas en las que un usuario es el mejor postor.
     */
    List<Subasta> findByMejorPostorId(Long mejorPostorId);
}