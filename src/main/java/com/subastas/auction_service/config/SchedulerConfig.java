package com.subastas.auction_service.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

@Configuration
@EnableScheduling
public class SchedulerConfig {

    private static final Logger logger =
            LoggerFactory.getLogger(SchedulerConfig.class);

    /**
     * Configura el planificador utilizado por las tareas
     * marcadas con @Scheduled.
     */
    @Bean
    public TaskScheduler taskScheduler() {

        ThreadPoolTaskScheduler scheduler =
                new ThreadPoolTaskScheduler();

        /*
         * Permite ejecutar hasta dos tareas programadas
         * simultáneamente.
         */
        scheduler.setPoolSize(2);

        /*
         * Nombre que tendrán los hilos del scheduler.
         * Facilita identificarlos en la consola.
         */
        scheduler.setThreadNamePrefix(
                "subasta-scheduler-"
        );

        /*
         * Espera a que las tareas que se están ejecutando
         * terminen antes de apagar la aplicación.
         */
        scheduler.setWaitForTasksToCompleteOnShutdown(true);

        /*
         * Tiempo máximo de espera durante el apagado.
         */
        scheduler.setAwaitTerminationSeconds(30);

        /*
         * Registra errores no controlados dentro
         * de las tareas programadas.
         */
        scheduler.setErrorHandler(error ->
                logger.error(
                        "Error durante la ejecución de una tarea programada",
                        error
                )
        );

        return scheduler;
    }
}