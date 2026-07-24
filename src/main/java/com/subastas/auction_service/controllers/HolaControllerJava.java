package com.subastas.auction_service.controllers;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;

@Controller
public class HolaControllerJava {

    @GetMapping("/")
    public String inicio() {
        return "redirect:/login.html";
    }

    @GetMapping("/hola")
    @ResponseBody
    public String hola() {
        return "Auction Service funcionando";
    }
}