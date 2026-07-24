package com.subastas.auction_service.services;

import com.subastas.auction_service.enums.EstadoProducto;
import com.subastas.auction_service.enums.EstadoSubasta;
import com.subastas.auction_service.entities.Producto;
import com.subastas.auction_service.entities.Subasta;
import com.subastas.auction_service.repositories.ProductoRepository;
import com.subastas.auction_service.repositories.SubastaRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class CierreSubastaService {

    private final SubastaRepository subastaRepository;
    private final ProductoRepository productoRepository;

    public CierreSubastaService(
            SubastaRepository subastaRepository,
            ProductoRepository productoRepository
    ) {
        this.subastaRepository = subastaRepository;
        this.productoRepository = productoRepository;
    }

    /**
     * Activa las subastas programadas cuya fecha de inicio
     * ya haya llegado.
     *
     * @return cantidad de subastas activadas
     */
    @Transactional
    public int activarSubastasProgramadas() {

        LocalDateTime ahora = LocalDateTime.now();

        List<Subasta> subastasPorActivar =
                subastaRepository.buscarSubastasPorActivar(
                        EstadoSubasta.PROGRAMADA,
                        ahora
                );

        for (Subasta subasta : subastasPorActivar) {

            subasta.setEstado(EstadoSubasta.ACTIVA);

            Producto producto = buscarProducto(
                    subasta.getProductoId()
            );

            producto.setEstado(EstadoProducto.SUBASTADO);

            productoRepository.save(producto);
            subastaRepository.save(subasta);
        }

        return subastasPorActivar.size();
    }

    /**
     * Cierra las subastas cuya fecha de cierre ya pasó.
     *
     * También procesa subastas programadas que vencieron
     * mientras la aplicación se encontraba apagada.
     *
     * @return cantidad de subastas cerradas
     */
    @Transactional
    public int cerrarSubastasVencidas() {

        LocalDateTime ahora = LocalDateTime.now();

        List<Subasta> subastasVencidas =
                new ArrayList<>(
                        subastaRepository.buscarSubastasVencidas(
                                EstadoSubasta.ACTIVA,
                                ahora
                        )
                );

        /*
         * Busca subastas programadas que ya pasaron su fecha
         * de cierre y que nunca fueron activadas.
         */
        List<Subasta> programadasVencidas =
                subastaRepository
                        .findByEstado(EstadoSubasta.PROGRAMADA)
                        .stream()
                        .filter(subasta ->
                                !subasta.getFechaCierre().isAfter(ahora)
                        )
                        .toList();

        subastasVencidas.addAll(programadasVencidas);

        for (Subasta subasta : subastasVencidas) {

            Producto producto = buscarProducto(
                    subasta.getProductoId()
            );

            boolean tieneGanador =
                    subasta.getPujaGanadoraId() != null
                            && subasta.getMejorPostorId() != null;

            if (tieneGanador) {

                subasta.setEstado(EstadoSubasta.FINALIZADA);
                producto.setEstado(EstadoProducto.VENDIDO);

                /*
                 * Integración pendiente con la cartera:
                 *
                 * 1. Cobrar el saldo retenido al ganador.
                 * 2. Transferir el dinero al vendedor.
                 * 3. Registrar el movimiento.
                 * 4. Notificar al ganador y al vendedor.
                 */

            } else {

                subasta.setEstado(EstadoSubasta.SIN_PUJAS);
                producto.setEstado(EstadoProducto.DISPONIBLE);
            }

            productoRepository.save(producto);
            subastaRepository.save(subasta);
        }

        return subastasVencidas.size();
    }

    private Producto buscarProducto(Long productoId) {

        return productoRepository
                .findById(productoId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "No se encontró el producto relacionado con ID: "
                                        + productoId
                        )
                );
    }
}