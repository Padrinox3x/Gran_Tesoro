package com.subastas.auction_service.services;

import com.subastas.auction_service.dto.CrearProductoRequest;
import com.subastas.auction_service.dto.ProductoResponse;
import com.subastas.auction_service.enums.EstadoProducto;
import com.subastas.auction_service.entities.Producto;
import com.subastas.auction_service.repositories.ProductoRepository;
import com.subastas.auction_service.repositories.SubastaRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ProductoService {

    private final ProductoRepository productoRepository;
    private final SubastaRepository subastaRepository;

    public ProductoService(
            ProductoRepository productoRepository,
            SubastaRepository subastaRepository
    ) {
        this.productoRepository = productoRepository;
        this.subastaRepository = subastaRepository;
    }

    /**
     * Registra un producto nuevo en el inventario.
     */
    @Transactional
    public ProductoResponse crearProducto(
            CrearProductoRequest request,
            Long propietarioId
    ) {

        if (propietarioId == null) {
            throw new IllegalArgumentException(
                    "El propietario del producto es obligatorio"
            );
        }

        Producto producto = new Producto();

        producto.setPropietarioId(propietarioId);
        producto.setNombre(request.nombre().trim());
        producto.setDescripcion(request.descripcion().trim());
        producto.setImagenUrl(request.imagenUrl());
        producto.setCantidadDisponible(request.cantidadDisponible());
        producto.setEstado(EstadoProducto.DISPONIBLE);
        producto.setFechaRegistro(LocalDateTime.now());

        Producto productoGuardado =
                productoRepository.save(producto);

        return convertirAResponse(productoGuardado);
    }

    /**
     * Obtiene un producto por su identificador.
     */
    @Transactional(readOnly = true)
    public ProductoResponse obtenerProducto(Long productoId) {

        Producto producto = buscarProducto(productoId);

        return convertirAResponse(producto);
    }

    /**
     * Obtiene todos los productos.
     */
    @Transactional(readOnly = true)
    public List<ProductoResponse> listarProductos() {

        return productoRepository
                .findAll()
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Obtiene los productos pertenecientes a un usuario.
     */
    @Transactional(readOnly = true)
    public List<ProductoResponse> listarPorPropietario(
            Long propietarioId
    ) {

        return productoRepository
                .findByPropietarioId(propietarioId)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Obtiene los productos que se encuentran disponibles.
     */
    @Transactional(readOnly = true)
    public List<ProductoResponse> listarDisponibles() {

        return productoRepository
                .findByEstado(EstadoProducto.DISPONIBLE)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Actualiza un producto.
     *
     * Por el momento se reutiliza CrearProductoRequest.
     */
    @Transactional
    public ProductoResponse actualizarProducto(
            Long productoId,
            Long propietarioId,
            CrearProductoRequest request
    ) {

        Producto producto = buscarProducto(productoId);

        validarPropietario(producto, propietarioId);

        if (producto.getEstado() != EstadoProducto.DISPONIBLE) {
            throw new IllegalStateException(
                    "Solo se pueden modificar productos disponibles"
            );
        }

        producto.setNombre(request.nombre().trim());
        producto.setDescripcion(request.descripcion().trim());
        producto.setImagenUrl(request.imagenUrl());
        producto.setCantidadDisponible(request.cantidadDisponible());

        Producto productoActualizado =
                productoRepository.save(producto);

        return convertirAResponse(productoActualizado);
    }

    /**
     * Elimina un producto del inventario.
     */
    @Transactional
    public void eliminarProducto(
            Long productoId,
            Long propietarioId
    ) {

        Producto producto = buscarProducto(productoId);

        validarPropietario(producto, propietarioId);

        if (producto.getEstado() != EstadoProducto.DISPONIBLE) {
            throw new IllegalStateException(
                    "No se puede eliminar un producto que está reservado, subastado o vendido"
            );
        }

        if (subastaRepository.existsByProductoId(productoId)) {
            throw new IllegalStateException(
                    "No se puede eliminar el producto porque está relacionado con una subasta"
            );
        }

        productoRepository.delete(producto);
    }

    private Producto buscarProducto(Long productoId) {

        return productoRepository
                .findById(productoId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "No se encontró el producto con ID: "
                                        + productoId
                        )
                );
    }

    private void validarPropietario(
            Producto producto,
            Long propietarioId
    ) {

        if (!producto.getPropietarioId().equals(propietarioId)) {
            throw new IllegalStateException(
                    "No tienes permisos para modificar este producto"
            );
        }
    }

    private ProductoResponse convertirAResponse(
            Producto producto
    ) {

        return new ProductoResponse(
                producto.getId(),
                producto.getPropietarioId(),
                producto.getNombre(),
                producto.getDescripcion(),
                producto.getImagenUrl(),
                producto.getCantidadDisponible(),
                producto.getEstado(),
                producto.getFechaRegistro()
        );
    }
}