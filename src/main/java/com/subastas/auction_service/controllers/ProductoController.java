package com.subastas.auction_service.controllers;

import com.subastas.auction_service.dto.CrearProductoRequest;
import com.subastas.auction_service.dto.ProductoResponse;
import com.subastas.auction_service.services.ProductoService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/productos")
public class ProductoController {

    private final ProductoService productoService;

    public ProductoController(ProductoService productoService) {
        this.productoService = productoService;
    }

    /**
     * Registra un nuevo producto.
     *
     * POST /api/productos
     */
    @PostMapping
    public ResponseEntity<ProductoResponse> crearProducto(
            @RequestHeader("X-Usuario-Id") Long propietarioId,
            @Valid @RequestBody CrearProductoRequest request
    ) {

        ProductoResponse producto =
                productoService.crearProducto(
                        request,
                        propietarioId
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(producto);
    }

    /**
     * Obtiene todos los productos.
     *
     * GET /api/productos
     */
    @GetMapping
    public ResponseEntity<List<ProductoResponse>> listarProductos() {

        List<ProductoResponse> productos =
                productoService.listarProductos();

        return ResponseEntity.ok(productos);
    }

    /**
     * Obtiene un producto por su ID.
     *
     * GET /api/productos/{productoId}
     */
    @GetMapping("/{productoId}")
    public ResponseEntity<ProductoResponse> obtenerProducto(
            @PathVariable Long productoId
    ) {

        ProductoResponse producto =
                productoService.obtenerProducto(productoId);

        return ResponseEntity.ok(producto);
    }

    /**
     * Obtiene los productos del usuario autenticado.
     *
     * GET /api/productos/mis-productos
     */
    @GetMapping("/mis-productos")
    public ResponseEntity<List<ProductoResponse>> listarMisProductos(
            @RequestHeader("X-Usuario-Id") Long propietarioId
    ) {

        List<ProductoResponse> productos =
                productoService.listarPorPropietario(
                        propietarioId
                );

        return ResponseEntity.ok(productos);
    }

    /**
     * Obtiene todos los productos disponibles.
     *
     * GET /api/productos/disponibles
     */
    @GetMapping("/disponibles")
    public ResponseEntity<List<ProductoResponse>> listarDisponibles() {

        List<ProductoResponse> productos =
                productoService.listarDisponibles();

        return ResponseEntity.ok(productos);
    }

    /**
     * Actualiza un producto.
     *
     * PUT /api/productos/{productoId}
     */
    @PutMapping("/{productoId}")
    public ResponseEntity<ProductoResponse> actualizarProducto(
            @PathVariable Long productoId,
            @RequestHeader("X-Usuario-Id") Long propietarioId,
            @Valid @RequestBody CrearProductoRequest request
    ) {

        ProductoResponse producto =
                productoService.actualizarProducto(
                        productoId,
                        propietarioId,
                        request
                );

        return ResponseEntity.ok(producto);
    }

    /**
     * Elimina un producto.
     *
     * DELETE /api/productos/{productoId}
     */
    @DeleteMapping("/{productoId}")
    public ResponseEntity<Void> eliminarProducto(
            @PathVariable Long productoId,
            @RequestHeader("X-Usuario-Id") Long propietarioId
    ) {

        productoService.eliminarProducto(
                productoId,
                propietarioId
        );

        return ResponseEntity.noContent().build();
    }
}