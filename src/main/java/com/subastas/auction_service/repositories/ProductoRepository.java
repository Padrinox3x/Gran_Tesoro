package com.subastas.auction_service.repositories;

import com.subastas.auction_service.enums.EstadoProducto;
import com.subastas.auction_service.entities.Producto;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductoRepository extends JpaRepository<Producto, Long> {

    // Obtener todos los productos de un propietario
    List<Producto> findByPropietarioId(Long propietarioId);

    // Obtener los productos de un propietario por estado
    List<Producto> findByPropietarioIdAndEstado(
            Long propietarioId,
            EstadoProducto estado
    );

    // Obtener productos por estado
    List<Producto> findByEstado(EstadoProducto estado);

    // Buscar productos que contengan un texto en el nombre
    List<Producto> findByNombreContainingIgnoreCase(String nombre);

    // Comprobar si el propietario tiene el producto
    boolean existsByIdAndPropietarioId(
            Long id,
            Long propietarioId
    );
}