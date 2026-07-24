package com.subastas.auction_service.services;

import com.subastas.auction_service.dto.CrearSubastaRequest;
import com.subastas.auction_service.dto.SubastaResponse;
import com.subastas.auction_service.enums.EstadoProducto;
import com.subastas.auction_service.enums.EstadoSubasta;
import com.subastas.auction_service.entities.Producto;
import com.subastas.auction_service.entities.Subasta;
import com.subastas.auction_service.repositories.ProductoRepository;
import com.subastas.auction_service.repositories.PujaRepository;
import com.subastas.auction_service.repositories.SubastaRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SubastaService {

    private final SubastaRepository subastaRepository;
    private final ProductoRepository productoRepository;
    private final PujaRepository pujaRepository;

    public SubastaService(
            SubastaRepository subastaRepository,
            ProductoRepository productoRepository,
            PujaRepository pujaRepository
    ) {
        this.subastaRepository = subastaRepository;
        this.productoRepository = productoRepository;
        this.pujaRepository = pujaRepository;
    }

    /**
     * Crea una publicación de subasta.
     */
    @Transactional
    public SubastaResponse crearSubasta(
            CrearSubastaRequest request,
            Long vendedorId
    ) {

        if (vendedorId == null) {
            throw new IllegalArgumentException(
                    "El vendedor es obligatorio"
            );
        }

        Producto producto = productoRepository
                .findById(request.productoId())
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "No se encontró el producto con ID: "
                                        + request.productoId()
                        )
                );

        if (!producto.getPropietarioId().equals(vendedorId)) {
            throw new IllegalStateException(
                    "No puedes subastar un producto que no te pertenece"
            );
        }

        if (producto.getEstado() != EstadoProducto.DISPONIBLE) {
            throw new IllegalStateException(
                    "El producto no se encuentra disponible"
            );
        }

        if (subastaRepository.existsByProductoId(producto.getId())) {
            throw new IllegalStateException(
                    "El producto ya está relacionado con una subasta"
            );
        }

        if (!request.fechaCierre().isAfter(request.fechaInicio())) {
            throw new IllegalArgumentException(
                    "La fecha de cierre debe ser posterior a la fecha de inicio"
            );
        }

        LocalDateTime ahora = LocalDateTime.now();

        if (!request.fechaCierre().isAfter(ahora)) {
            throw new IllegalArgumentException(
                    "La fecha de cierre debe ser futura"
            );
        }

        EstadoSubasta estadoInicial;

        if (request.fechaInicio().isAfter(ahora)) {
            estadoInicial = EstadoSubasta.PROGRAMADA;
        } else {
            estadoInicial = EstadoSubasta.ACTIVA;
        }

        Subasta subasta = new Subasta();

        subasta.setProductoId(producto.getId());
        subasta.setVendedorId(vendedorId);
        subasta.setPrecioInicial(request.precioInicial());
        subasta.setPrecioActual(request.precioInicial());
        subasta.setIncrementoMinimo(request.incrementoMinimo());
        subasta.setFechaInicio(request.fechaInicio());
        subasta.setFechaCierre(request.fechaCierre());
        subasta.setEstado(estadoInicial);
        subasta.setMejorPostorId(null);
        subasta.setPujaGanadoraId(null);

        Subasta subastaGuardada =
                subastaRepository.save(subasta);

        if (estadoInicial == EstadoSubasta.ACTIVA) {
            producto.setEstado(EstadoProducto.SUBASTADO);
        } else {
            producto.setEstado(EstadoProducto.RESERVADO);
        }

        productoRepository.save(producto);

        return convertirAResponse(subastaGuardada);
    }

    /**
     * Obtiene una subasta por su identificador.
     */
    @Transactional(readOnly = true)
    public SubastaResponse obtenerSubasta(Long subastaId) {

        Subasta subasta = buscarSubasta(subastaId);

        return convertirAResponse(subasta);
    }

    /**
     * Obtiene todas las subastas.
     */
    @Transactional(readOnly = true)
    public List<SubastaResponse> listarSubastas() {

        return subastaRepository
                .findAll()
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Obtiene las subastas activas ordenadas por fecha de cierre.
     */
    @Transactional(readOnly = true)
    public List<SubastaResponse> listarSubastasActivas() {

        return subastaRepository
                .findByEstadoOrderByFechaCierreAsc(
                        EstadoSubasta.ACTIVA
                )
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Obtiene las subastas publicadas por un vendedor.
     */
    @Transactional(readOnly = true)
    public List<SubastaResponse> listarPorVendedor(
            Long vendedorId
    ) {

        return subastaRepository
                .findByVendedorId(vendedorId)
                .stream()
                .map(this::convertirAResponse)
                .toList();
    }

    /**
     * Cancela una subasta.
     *
     * Solamente puede cancelarse cuando todavía no tiene pujas.
     */
    @Transactional
    public SubastaResponse cancelarSubasta(
            Long subastaId,
            Long vendedorId
    ) {

        Subasta subasta = buscarSubasta(subastaId);

        if (!subasta.getVendedorId().equals(vendedorId)) {
            throw new IllegalStateException(
                    "No tienes permisos para cancelar esta subasta"
            );
        }

        if (subasta.getEstado() == EstadoSubasta.FINALIZADA
                || subasta.getEstado() == EstadoSubasta.CANCELADA
                || subasta.getEstado() == EstadoSubasta.SIN_PUJAS) {

            throw new IllegalStateException(
                    "La subasta ya no puede cancelarse"
            );
        }

        if (pujaRepository.existsBySubastaId(subastaId)) {
            throw new IllegalStateException(
                    "No se puede cancelar una subasta que ya tiene pujas"
            );
        }

        subasta.setEstado(EstadoSubasta.CANCELADA);

        Producto producto = productoRepository
                .findById(subasta.getProductoId())
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "No se encontró el producto relacionado"
                        )
                );

        producto.setEstado(EstadoProducto.DISPONIBLE);

        productoRepository.save(producto);

        Subasta subastaCancelada =
                subastaRepository.save(subasta);

        return convertirAResponse(subastaCancelada);
    }

    private Subasta buscarSubasta(Long subastaId) {

        return subastaRepository
                .findById(subastaId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "No se encontró la subasta con ID: "
                                        + subastaId
                        )
                );
    }

   private SubastaResponse convertirAResponse(Subasta subasta) {

    Producto producto = productoRepository
            .findById(subasta.getProductoId())
            .orElse(null);

    SubastaResponse response = new SubastaResponse();

    response.setId(subasta.getId());

    response.setProductoId(
            subasta.getProductoId()
    );

    if (producto != null) {

        response.setProductoNombre(
                producto.getNombre()
        );

        response.setProductoDescripcion(
                producto.getDescripcion()
        );

        response.setProductoImagenUrl(
                producto.getImagenUrl()
        );
    }

    response.setVendedorId(
            subasta.getVendedorId()
    );

    response.setPrecioInicial(
            subasta.getPrecioInicial()
    );

    response.setPrecioActual(
            subasta.getPrecioActual()
    );

    response.setIncrementoMinimo(
            subasta.getIncrementoMinimo()
    );

    response.setFechaInicio(
            subasta.getFechaInicio()
    );

    response.setFechaCierre(
            subasta.getFechaCierre()
    );

    response.setEstado(
            subasta.getEstado()
    );

    response.setTotalPujas(
            0
    );

    return response;
}
}