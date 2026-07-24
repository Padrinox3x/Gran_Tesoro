"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_PRODUCTOS = "/api/productos";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/800x600/111528/f5be4f?text=Gran+Tesoro";

let productoActual = null;

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

const productoId =
    document.body.dataset.productoId;

const estadoCarga =
    document.getElementById("estadoCarga");

const contenidoDetalle =
    document.getElementById("contenidoDetalle");

const mensajeError =
    document.getElementById("mensajeError");

const mensajeExito =
    document.getElementById("mensajeExito");

const detalleImagen =
    document.getElementById("detalleImagen");

const detalleEstado =
    document.getElementById("detalleEstado");

const detalleIdentificador =
    document.getElementById("detalleIdentificador");

const detalleNombre =
    document.getElementById("detalleNombre");

const detalleDescripcion =
    document.getElementById("detalleDescripcion");

const detalleCantidad =
    document.getElementById("detalleCantidad");

const detalleEstadoTexto =
    document.getElementById("detalleEstadoTexto");

const detalleFecha =
    document.getElementById("detalleFecha");

const detallePropietario =
    document.getElementById("detallePropietario");

const mensajeNoDisponible =
    document.getElementById("mensajeNoDisponible");

const botonEditar =
    document.getElementById("botonEditar");

const botonSubastar =
    document.getElementById("botonSubastar");

const botonEliminar =
    document.getElementById("botonEliminar");

const modalEliminar =
    document.getElementById("modalEliminar");

const nombreProductoEliminar =
    document.getElementById("nombreProductoEliminar");

const botonCancelarEliminacion =
    document.getElementById("botonCancelarEliminacion");

const botonConfirmarEliminacion =
    document.getElementById("botonConfirmarEliminacion");

// =====================================================
// INICIO
// =====================================================

document.addEventListener("DOMContentLoaded", iniciarPagina);

async function iniciarPagina() {

    registrarEventos();

    const sesion = obtenerSesion();

    if (!sesion) {
        mostrarError(
            "No se encontró una sesión válida. Inicia sesión nuevamente."
        );

        setTimeout(redirigirAlLogin, 1500);
        return;
    }

    if (!esIdValido(productoId)) {
        mostrarError(
            "El identificador del producto no es válido."
        );

        ocultarCarga();
        return;
    }

    await cargarProducto(sesion);
}

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    botonEditar.addEventListener(
        "click",
        editarProducto
    );

    botonSubastar.addEventListener(
        "click",
        publicarEnSubasta
    );

    botonEliminar.addEventListener(
        "click",
        abrirModalEliminar
    );

    botonCancelarEliminacion.addEventListener(
        "click",
        cerrarModalEliminar
    );

    botonConfirmarEliminacion.addEventListener(
        "click",
        eliminarProducto
    );

    detalleImagen.addEventListener(
        "error",
        usarImagenPredeterminada
    );

    modalEliminar.addEventListener(
        "click",
        cerrarModalAlPulsarFondo
    );

    document.addEventListener(
        "keydown",
        cerrarModalConEscape
    );
}

// =====================================================
// CONSULTAR PRODUCTO
// =====================================================

async function cargarProducto(sesion) {

    mostrarCarga();
    ocultarMensajes();

    try {

        const respuesta = await fetch(
            `${API_PRODUCTOS}/${productoId}`,
            {
                method: "GET",

                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${sesion.token}`,
                    "X-Usuario-Id": sesion.usuarioId
                }
            }
        );

        if (
            respuesta.status === 401 ||
            respuesta.status === 403
        ) {
            limpiarSesion();

            throw new Error(
                "Tu sesión expiró o no tienes autorización."
            );
        }

        if (respuesta.status === 404) {
            throw new Error(
                "El producto solicitado no existe."
            );
        }

        if (!respuesta.ok) {
            throw new Error(
                await obtenerMensajeError(respuesta)
            );
        }

        productoActual = await respuesta.json();

        mostrarProducto(productoActual, sesion);

        contenidoDetalle.classList.remove("oculto");

    } catch (error) {

        console.error(
            "Error al consultar el producto:",
            error
        );

        mostrarError(
            error.message ||
            "No fue posible consultar el producto."
        );

        contenidoDetalle.classList.add("oculto");

    } finally {
        ocultarCarga();
    }
}

// =====================================================
// MOSTRAR INFORMACIÓN
// =====================================================

function mostrarProducto(producto, sesion) {

    detalleImagen.src =
        producto.imagenUrl || IMAGEN_PREDETERMINADA;

    detalleImagen.alt =
        `Imagen de ${producto.nombre || "producto"}`;

    detalleIdentificador.textContent =
        `Producto #${producto.id ?? productoId}`;

    detalleNombre.textContent =
        producto.nombre || "Producto sin nombre";

    detalleDescripcion.textContent =
        producto.descripcion ||
        "Este producto no tiene descripción.";

    detalleCantidad.textContent =
        producto.cantidadDisponible ?? 0;

    detalleEstadoTexto.textContent =
        obtenerTextoEstado(producto.estado);

    detalleFecha.textContent =
        formatearFecha(producto.fechaRegistro);

    detallePropietario.textContent =
        producto.propietarioId ?? "—";

    actualizarEtiquetaEstado(
        producto.estado
    );

    configurarAcciones(
        producto,
        sesion.usuarioId
    );
}

function actualizarEtiquetaEstado(estado) {

    detalleEstado.textContent =
        obtenerTextoEstado(estado);

    detalleEstado.className =
        `detalle-estado ${obtenerClaseEstado(estado)}`;
}

function configurarAcciones(
    producto,
    usuarioId
) {

    const esPropietario =
        String(producto.propietarioId) ===
        String(usuarioId);

    const estaDisponible =
        producto.estado === "DISPONIBLE";

    const puedeModificar =
        esPropietario && estaDisponible;

    botonEditar.disabled =
        !puedeModificar;

    botonSubastar.disabled =
        !puedeModificar;

    botonEliminar.disabled =
        !puedeModificar;

    if (!esPropietario) {

        mensajeNoDisponible.textContent =
            "Este producto pertenece a otro usuario. " +
            "No puedes editarlo, eliminarlo ni publicarlo en una subasta.";

        mensajeNoDisponible.classList.remove(
            "oculto"
        );

        return;
    }

    if (!estaDisponible) {

        mensajeNoDisponible.textContent =
            "Este producto no se encuentra disponible para edición, " +
            "eliminación o publicación en una nueva subasta.";

        mensajeNoDisponible.classList.remove(
            "oculto"
        );

        return;
    }

    mensajeNoDisponible.classList.add(
        "oculto"
    );
}

// =====================================================
// EDITAR Y SUBASTAR
// =====================================================

function editarProducto() {

    if (!productoActual) {
        return;
    }

    if (productoActual.estado !== "DISPONIBLE") {
        mostrarError(
            "Solo se pueden editar productos disponibles."
        );

        return;
    }

    window.location.href =
        `/productos/${productoActual.id}/editar`;
}

function publicarEnSubasta() {

    if (!productoActual) {
        return;
    }

    if (productoActual.estado !== "DISPONIBLE") {
        mostrarError(
            "Solo se pueden subastar productos disponibles."
        );

        return;
    }

    window.location.href =
        `/subastas/crear?productoId=${productoActual.id}`;
}

// =====================================================
// MODAL DE ELIMINACIÓN
// =====================================================

function abrirModalEliminar() {

    if (!productoActual) {
        return;
    }

    if (productoActual.estado !== "DISPONIBLE") {
        mostrarError(
            "No se puede eliminar un producto que no está disponible."
        );

        return;
    }

    nombreProductoEliminar.textContent =
        productoActual.nombre ||
        "este producto";

    modalEliminar.classList.remove(
        "oculto"
    );

    botonConfirmarEliminacion.focus();
}

function cerrarModalEliminar() {

    modalEliminar.classList.add(
        "oculto"
    );

    botonEliminar.focus();
}

function cerrarModalAlPulsarFondo(evento) {

    if (evento.target === modalEliminar) {
        cerrarModalEliminar();
    }
}

function cerrarModalConEscape(evento) {

    if (
        evento.key === "Escape" &&
        !modalEliminar.classList.contains("oculto")
    ) {
        cerrarModalEliminar();
    }
}

// =====================================================
// ELIMINAR PRODUCTO
// =====================================================

async function eliminarProducto() {

    const sesion = obtenerSesion();

    if (!sesion) {

        mostrarError(
            "No se encontró una sesión válida."
        );

        cerrarModalEliminar();

        setTimeout(redirigirAlLogin, 1500);
        return;
    }

    if (!productoActual) {
        return;
    }

    cambiarEstadoBotonEliminar(true);
    ocultarMensajes();

    try {

        const respuesta = await fetch(
            `${API_PRODUCTOS}/${productoActual.id}`,
            {
                method: "DELETE",

                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${sesion.token}`,
                    "X-Usuario-Id": sesion.usuarioId
                }
            }
        );

        if (
            respuesta.status === 401 ||
            respuesta.status === 403
        ) {
            limpiarSesion();

            throw new Error(
                "Tu sesión expiró o no tienes permisos para eliminar este producto."
            );
        }

        if (!respuesta.ok) {
            throw new Error(
                await obtenerMensajeError(respuesta)
            );
        }

        cerrarModalEliminar();

        mostrarExito(
            `El producto "${productoActual.nombre}" fue eliminado correctamente.`
        );

        botonEditar.disabled = true;
        botonSubastar.disabled = true;
        botonEliminar.disabled = true;

        setTimeout(() => {
            window.location.href = "/productos";
        }, 1300);

    } catch (error) {

        console.error(
            "Error al eliminar el producto:",
            error
        );

        cerrarModalEliminar();

        mostrarError(
            error.message ||
            "No fue posible eliminar el producto."
        );

    } finally {
        cambiarEstadoBotonEliminar(false);
    }
}

function cambiarEstadoBotonEliminar(eliminando) {

    botonConfirmarEliminacion.disabled =
        eliminando;

    botonCancelarEliminacion.disabled =
        eliminando;

    botonConfirmarEliminacion.textContent =
        eliminando
            ? "Eliminando..."
            : "Sí, eliminar";
}

// =====================================================
// SESIÓN
// =====================================================

function obtenerSesion() {

    const token =
        localStorage.getItem("token");

    const usuarioId =
        localStorage.getItem("usuarioId");

    if (
        !token ||
        token.trim() === "" ||
        !esIdValido(usuarioId)
    ) {
        return null;
    }

    return {
        token,
        usuarioId
    };
}

function limpiarSesion() {

    localStorage.removeItem("token");
    localStorage.removeItem("usuarioId");
    localStorage.removeItem("username");
    localStorage.removeItem("role");
}

function redirigirAlLogin() {

    window.location.href =
        "/login.html";
}

function esIdValido(valor) {

    if (
        valor === null ||
        valor === undefined ||
        String(valor).trim() === ""
    ) {
        return false;
    }

    const numero =
        Number(valor);

    return (
        Number.isInteger(numero) &&
        numero > 0
    );
}

// =====================================================
// ESTADOS VISUALES
// =====================================================

function mostrarCarga() {

    estadoCarga.classList.remove(
        "oculto"
    );

    contenidoDetalle.classList.add(
        "oculto"
    );
}

function ocultarCarga() {

    estadoCarga.classList.add(
        "oculto"
    );
}

function mostrarError(mensaje) {

    mensajeError.textContent =
        mensaje;

    mensajeError.classList.remove(
        "oculto"
    );

    mensajeExito.classList.add(
        "oculto"
    );

    mensajeError.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function mostrarExito(mensaje) {

    mensajeExito.textContent =
        mensaje;

    mensajeExito.classList.remove(
        "oculto"
    );

    mensajeError.classList.add(
        "oculto"
    );

    mensajeExito.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function ocultarMensajes() {

    mensajeError.textContent = "";
    mensajeError.classList.add("oculto");

    mensajeExito.textContent = "";
    mensajeExito.classList.add("oculto");
}

// =====================================================
// FUNCIONES AUXILIARES
// =====================================================

function usarImagenPredeterminada() {

    if (
        detalleImagen.src !==
        IMAGEN_PREDETERMINADA
    ) {
        detalleImagen.src =
            IMAGEN_PREDETERMINADA;
    }
}

function obtenerTextoEstado(estado) {

    const estados = {
        DISPONIBLE: "Disponible",
        RESERVADO: "Reservado",
        SUBASTADO: "En subasta",
        VENDIDO: "Vendido"
    };

    return estados[estado] ||
        "Sin estado";
}

function obtenerClaseEstado(estado) {

    const clases = {
        DISPONIBLE: "estado-disponible",
        RESERVADO: "estado-reservado",
        SUBASTADO: "estado-subastado",
        VENDIDO: "estado-vendido"
    };

    return clases[estado] ||
        "estado-reservado";
}

function formatearFecha(fecha) {

    if (!fecha) {
        return "Sin fecha";
    }

    const fechaObjeto =
        new Date(fecha);

    if (
        Number.isNaN(
            fechaObjeto.getTime()
        )
    ) {
        return "Fecha inválida";
    }

    return new Intl.DateTimeFormat(
        "es-MX",
        {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    ).format(fechaObjeto);
}

async function obtenerMensajeError(respuesta) {

    try {

        const contenido =
            await respuesta.json();

        return contenido.message ||
            contenido.mensaje ||
            contenido.error ||
            `Error HTTP ${respuesta.status}`;

    } catch (error) {

        return `Error HTTP ${respuesta.status}`;
    }
}