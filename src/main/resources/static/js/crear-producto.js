"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_PRODUCTOS = "/api/productos";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/800x500/111528/f5be4f?text=Gran+Tesoro";

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

const formulario =
    document.getElementById("formularioProducto");

const nombre =
    document.getElementById("nombre");

const descripcion =
    document.getElementById("descripcion");

const imagenUrl =
    document.getElementById("imagenUrl");

const cantidadDisponible =
    document.getElementById("cantidadDisponible");

const botonGuardar =
    document.getElementById("botonGuardar");

const mensajeErrorGeneral =
    document.getElementById("mensajeErrorGeneral");

const mensajeExito =
    document.getElementById("mensajeExito");

const errorNombre =
    document.getElementById("errorNombre");

const errorDescripcion =
    document.getElementById("errorDescripcion");

const errorImagenUrl =
    document.getElementById("errorImagenUrl");

const errorCantidad =
    document.getElementById("errorCantidad");

const contadorNombre =
    document.getElementById("contadorNombre");

const contadorDescripcion =
    document.getElementById("contadorDescripcion");

const contadorImagen =
    document.getElementById("contadorImagen");

const vistaPreviaNombre =
    document.getElementById("vistaPreviaNombre");

const vistaPreviaDescripcion =
    document.getElementById("vistaPreviaDescripcion");

const vistaPreviaImagen =
    document.getElementById("vistaPreviaImagen");

const vistaPreviaCantidad =
    document.getElementById("vistaPreviaCantidad");

// =====================================================
// INICIO
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    const sesion = obtenerSesion();

    if (!sesion) {
        redirigirAlLogin();
        return;
    }

    registrarEventos();
    actualizarContadores();
    actualizarVistaPrevia();
});

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    formulario.addEventListener(
        "submit",
        registrarProducto
    );

    nombre.addEventListener("input", () => {

        contadorNombre.textContent =
            `${nombre.value.length}/100`;

        limpiarErrorCampo(
            nombre,
            errorNombre
        );

        actualizarVistaPrevia();
    });

    descripcion.addEventListener("input", () => {

        contadorDescripcion.textContent =
            `${descripcion.value.length}/1000`;

        limpiarErrorCampo(
            descripcion,
            errorDescripcion
        );

        actualizarVistaPrevia();
    });

    imagenUrl.addEventListener("input", () => {

        contadorImagen.textContent =
            `${imagenUrl.value.length}/500`;

        limpiarErrorCampo(
            imagenUrl,
            errorImagenUrl
        );

        actualizarVistaPrevia();
    });

    cantidadDisponible.addEventListener("input", () => {

        limpiarErrorCampo(
            cantidadDisponible,
            errorCantidad
        );

        actualizarVistaPrevia();
    });

    vistaPreviaImagen.addEventListener(
        "error",
        usarImagenPredeterminada
    );
}

// =====================================================
// REGISTRAR PRODUCTO
// =====================================================

async function registrarProducto(evento) {

    evento.preventDefault();

    ocultarMensajes();
    limpiarTodosLosErrores();

    if (!validarFormulario()) {

        mostrarErrorGeneral(
            "Revisa los campos marcados antes de continuar."
        );

        return;
    }

    const sesion = obtenerSesion();

    if (!sesion) {

        mostrarErrorGeneral(
            "No se encontró una sesión válida. " +
            "Inicia sesión nuevamente."
        );

        setTimeout(
            redirigirAlLogin,
            1500
        );

        return;
    }

    const producto = {
        nombre: nombre.value.trim(),
        descripcion: descripcion.value.trim(),
        imagenUrl: imagenUrl.value.trim() || null,
        cantidadDisponible:
            Number.parseInt(
                cantidadDisponible.value,
                10
            )
    };

    cambiarEstadoBoton(true);

    try {

        const respuesta = await fetch(
            API_PRODUCTOS,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "Authorization":
                        `Bearer ${sesion.token}`,
                    "X-Usuario-Id":
                        sesion.usuarioId
                },

                body: JSON.stringify(producto)
            }
        );

        if (!respuesta.ok) {

            await procesarRespuestaConError(
                respuesta
            );

            return;
        }

        const productoRegistrado =
            await respuesta.json();

        mostrarExito(
            `El producto "${productoRegistrado.nombre}" ` +
            "se registró correctamente."
        );

        formulario.reset();

        cantidadDisponible.value = "1";

        actualizarContadores();
        actualizarVistaPrevia();

        setTimeout(() => {
            window.location.href = "/productos";
        }, 1500);

    } catch (error) {

        console.error(
            "Error al registrar el producto:",
            error
        );

        mostrarErrorGeneral(
            "No fue posible conectar con el servidor. " +
            "Verifica que la aplicación esté funcionando."
        );

    } finally {

        cambiarEstadoBoton(false);
    }
}

// =====================================================
// VALIDACIONES
// =====================================================

function validarFormulario() {

    let valido = true;

    const nombreValor =
        nombre.value.trim();

    const descripcionValor =
        descripcion.value.trim();

    const imagenValor =
        imagenUrl.value.trim();

    const cantidadValor =
        Number(cantidadDisponible.value);

    if (nombreValor.length < 3) {

        marcarErrorCampo(
            nombre,
            errorNombre,
            "El nombre debe tener al menos 3 caracteres."
        );

        valido = false;

    } else if (nombreValor.length > 100) {

        marcarErrorCampo(
            nombre,
            errorNombre,
            "El nombre no puede superar los 100 caracteres."
        );

        valido = false;
    }

    if (descripcionValor.length < 10) {

        marcarErrorCampo(
            descripcion,
            errorDescripcion,
            "La descripción debe tener al menos 10 caracteres."
        );

        valido = false;

    } else if (descripcionValor.length > 1000) {

        marcarErrorCampo(
            descripcion,
            errorDescripcion,
            "La descripción no puede superar los 1000 caracteres."
        );

        valido = false;
    }

    if (imagenValor.length > 500) {

        marcarErrorCampo(
            imagenUrl,
            errorImagenUrl,
            "La URL no puede superar los 500 caracteres."
        );

        valido = false;

    } else if (
        imagenValor !== "" &&
        !esUrlImagenValida(imagenValor)
    ) {

        marcarErrorCampo(
            imagenUrl,
            errorImagenUrl,
            "Ingresa una URL válida que comience con http:// o https://."
        );

        valido = false;
    }

    if (
        !Number.isInteger(cantidadValor) ||
        cantidadValor < 1
    ) {

        marcarErrorCampo(
            cantidadDisponible,
            errorCantidad,
            "La cantidad debe ser un número entero mayor que cero."
        );

        valido = false;
    }

    return valido;
}

function esUrlImagenValida(valor) {

    try {

        const url = new URL(valor);

        return (
            url.protocol === "http:" ||
            url.protocol === "https:"
        );

    } catch (error) {

        return false;
    }
}

function marcarErrorCampo(
    elemento,
    elementoError,
    mensaje
) {

    elemento.classList.add("invalido");
    elementoError.textContent = mensaje;
}

function limpiarErrorCampo(
    elemento,
    elementoError
) {

    elemento.classList.remove("invalido");
    elementoError.textContent = "";
}

function limpiarTodosLosErrores() {

    limpiarErrorCampo(
        nombre,
        errorNombre
    );

    limpiarErrorCampo(
        descripcion,
        errorDescripcion
    );

    limpiarErrorCampo(
        imagenUrl,
        errorImagenUrl
    );

    limpiarErrorCampo(
        cantidadDisponible,
        errorCantidad
    );
}

// =====================================================
// ERRORES DEL BACKEND
// =====================================================

async function procesarRespuestaConError(respuesta) {

    let contenido = null;

    try {

        contenido = await respuesta.json();

    } catch (error) {

        console.warn(
            "El servidor no devolvió un error en formato JSON."
        );
    }

    if (
        respuesta.status === 401 ||
        respuesta.status === 403
    ) {

        limpiarSesion();

        mostrarErrorGeneral(
            "Tu sesión expiró o no tienes permisos. " +
            "Inicia sesión nuevamente."
        );

        setTimeout(
            redirigirAlLogin,
            1500
        );

        return;
    }

    if (
        contenido &&
        typeof contenido === "object"
    ) {

        aplicarErroresDeValidacion(
            contenido
        );

        const mensaje =
            contenido.mensaje ||
            contenido.message ||
            contenido.error;

        if (mensaje) {

            mostrarErrorGeneral(mensaje);

            return;
        }
    }

    mostrarErrorGeneral(
        `No fue posible registrar el producto. ` +
        `Código HTTP: ${respuesta.status}.`
    );
}

function aplicarErroresDeValidacion(contenido) {

    const errores =
        contenido.errores ||
        contenido.errors ||
        contenido.validationErrors;

    if (
        !errores ||
        typeof errores !== "object"
    ) {
        return;
    }

    const configuracionCampos = {
        nombre: [
            nombre,
            errorNombre
        ],

        descripcion: [
            descripcion,
            errorDescripcion
        ],

        imagenUrl: [
            imagenUrl,
            errorImagenUrl
        ],

        cantidadDisponible: [
            cantidadDisponible,
            errorCantidad
        ]
    };

    Object.entries(errores).forEach(
        ([campo, mensaje]) => {

            const configuracion =
                configuracionCampos[campo];

            if (!configuracion) {
                return;
            }

            marcarErrorCampo(
                configuracion[0],
                configuracion[1],
                Array.isArray(mensaje)
                    ? mensaje.join(", ")
                    : String(mensaje)
            );
        }
    );
}

// =====================================================
// VISTA PREVIA
// =====================================================

function actualizarVistaPrevia() {

    const nombreValor =
        nombre.value.trim();

    const descripcionValor =
        descripcion.value.trim();

    const imagenValor =
        imagenUrl.value.trim();

    const cantidadValor =
        cantidadDisponible.value;

    vistaPreviaNombre.textContent =
        nombreValor ||
        "Nombre del producto";

    vistaPreviaDescripcion.textContent =
        descripcionValor ||
        "La descripción del producto aparecerá en este espacio.";

    vistaPreviaCantidad.textContent =
        cantidadValor &&
        Number(cantidadValor) > 0
            ? cantidadValor
            : "1";

    vistaPreviaImagen.src =
        imagenValor ||
        IMAGEN_PREDETERMINADA;
}

function usarImagenPredeterminada() {

    vistaPreviaImagen.src =
        IMAGEN_PREDETERMINADA;
}

function actualizarContadores() {

    contadorNombre.textContent =
        `${nombre.value.length}/100`;

    contadorDescripcion.textContent =
        `${descripcion.value.length}/1000`;

    contadorImagen.textContent =
        `${imagenUrl.value.length}/500`;
}

// =====================================================
// AUTENTICACIÓN
// =====================================================

function obtenerSesion() {

    const token =
        localStorage.getItem("token");

    const usuarioId =
        localStorage.getItem("usuarioId");

    if (
        !token ||
        token.trim() === "" ||
        !usuarioId ||
        usuarioId.trim() === ""
    ) {
        return null;
    }

    if (
        !Number.isInteger(Number(usuarioId)) ||
        Number(usuarioId) <= 0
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

// =====================================================
// MENSAJES Y BOTÓN
// =====================================================

function mostrarErrorGeneral(mensaje) {

    mensajeErrorGeneral.textContent =
        mensaje;

    mensajeErrorGeneral.classList.remove(
        "oculto"
    );

    mensajeErrorGeneral.scrollIntoView({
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

    mensajeExito.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function ocultarMensajes() {

    mensajeErrorGeneral.textContent = "";

    mensajeErrorGeneral.classList.add(
        "oculto"
    );

    mensajeExito.textContent = "";

    mensajeExito.classList.add(
        "oculto"
    );
}

function cambiarEstadoBoton(guardando) {

    botonGuardar.disabled =
        guardando;

    botonGuardar.textContent =
        guardando
            ? "Registrando..."
            : "Registrar producto";
}