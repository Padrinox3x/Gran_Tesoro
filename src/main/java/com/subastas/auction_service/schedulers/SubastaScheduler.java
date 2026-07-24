package com.subastas.auction_service.schedulers;

import com.subastas.auction_service.services.CierreSubastaService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class SubastaScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(SubastaScheduler.class);

    private final CierreSubastaService cierreSubastaService;

    public SubastaScheduler(
            CierreSubastaService cierreSubastaService
    ) {
        this.cierreSubastaService = cierreSubastaService;
    }

    /**
     * Revisa periódicamente las subastas:
     *
     * 1. Activa las subastas cuya fecha de inicio ya llegó.
     * 2. Finaliza las subastas cuya fecha de cierre ya pasó.
     *
     * Por defecto se ejecuta cada 5 segundos.
     */
    @Scheduled(
            fixedDelayString = "${subastas.scheduler.intervalo-ms:5000}",
            initialDelayString = "${subastas.scheduler.retraso-inicial-ms:3000}"
    )
    public void procesarSubastas() {

        try {
            logger.info("Iniciando revisión automática de subastas");

            int subastasActivadas =
                    cierreSubastaService.activarSubastasProgramadas();

            int subastasFinalizadas =
                    cierreSubastaService.cerrarSubastasVencidas();

            if (subastasActivadas > 0) {
                logger.info(
                        "Subastas activadas: {}",
                        subastasActivadas
                );
            }

            if (subastasFinalizadas > 0) {
                logger.info(
                        "Subastas finalizadas: {}",
                        subastasFinalizadas
                );
            }

        } catch (Exception exception) {

            logger.error(
                    "Ocurrió un error durante la revisión automática de subastas",
                    exception
            );
        }
    }
}