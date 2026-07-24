package com.subastas.auction_service.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.subastas.auction_service.entities.WalletMovement;

public interface WalletMovementRepository
        extends JpaRepository<WalletMovement, Long> {

    List<WalletMovement> findByUsuarioIdOrderByFechaDesc(Long usuarioId);

}