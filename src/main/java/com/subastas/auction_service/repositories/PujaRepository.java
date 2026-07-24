package com.subastas.auction_service.repositories;

import com.subastas.auction_service.entities.Puja;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PujaRepository extends JpaRepository<Puja, Long> {

    // Historial de pujas de una subasta, de la más reciente a la más antigua
    List<Puja> findBySubastaIdOrderByFechaPujaDesc(
            Long subastaId
    );

    // Historial ordenado desde la primera puja
    List<Puja> findBySubastaIdOrderByFechaPujaAsc(
            Long subastaId
    );

    // Todas las pujas realizadas por un usuario
    List<Puja> findByUsuarioIdOrderByFechaPujaDesc(
            Long usuarioId
    );

    // Pujas de un usuario dentro de una subasta
    List<Puja> findBySubastaIdAndUsuarioIdOrderByFechaPujaDesc(
            Long subastaId,
            Long usuarioId
    );

    // Obtener la puja más alta de una subasta
    Optional<Puja> findFirstBySubastaIdOrderByMontoDesc(
            Long subastaId
    );

    // Obtener la última puja registrada
    Optional<Puja> findFirstBySubastaIdOrderByFechaPujaDesc(
            Long subastaId
    );

    // Comprobar si una subasta ya tiene pujas
    boolean existsBySubastaId(Long subastaId);

    // Contar cuántas pujas tiene una subasta
    long countBySubastaId(Long subastaId);

    // Eliminar las pujas de una subasta
    void deleteBySubastaId(Long subastaId);
}