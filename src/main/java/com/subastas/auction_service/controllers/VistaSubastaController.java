package com.subastas.auction_service.controllers;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@Controller
public class VistaSubastaController {

    @GetMapping("/productos")
    public String mostrarProductos() {
        return "productos/productos";
    }

    @GetMapping("/productos/crear")
    public String mostrarFormularioCrearProducto() {
        return "productos/crear-producto";
    }

    @GetMapping("/productos/{productoId:[0-9]+}/editar")
    public String mostrarFormularioEditarProducto(
            @PathVariable Long productoId,
            Model model
    ) {
        model.addAttribute("productoId", productoId);

        return "productos/editar-producto";
    }

    @GetMapping("/productos/{productoId:[0-9]+}")
    public String mostrarDetalleProducto(
            @PathVariable Long productoId,
            Model model
    ) {
        model.addAttribute("productoId", productoId);

        return "productos/detalle-producto";
    }

     // =====================================================
    // SUBASTAS
    // =====================================================

    @GetMapping("/subastas")
    public String mostrarSubastas() {
        return "subastas/subastas";
    }

    @GetMapping("/subastas/crear")
    public String mostrarFormularioCrearSubasta() {
        return "subastas/crear-subasta";
    }

    @GetMapping("/subastas/mis-subastas")
    public String mostrarMisSubastas() {
        return "subastas/mis-subastas";
    }

    @GetMapping("/subastas/{subastaId:[0-9]+}")
    public String mostrarDetalleSubasta(
            @PathVariable Long subastaId,
            Model model
    ) {
        model.addAttribute("subastaId", subastaId);

        return "subastas/detalle-subasta";
    }

    @GetMapping("/subastas/{subastaId:[0-9]+}/resultado")
    public String mostrarResultadoSubasta(
            @PathVariable Long subastaId,
            Model model
    ) {
        model.addAttribute("subastaId", subastaId);

        return "subastas/resultado-subasta";
    }

   @GetMapping("/pujas/mis-pujas")
   public String mostrarMisPujas() {
    return "pujas/mis-pujas";
   }

}