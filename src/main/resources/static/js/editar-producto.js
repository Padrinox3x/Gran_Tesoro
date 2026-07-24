"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_PRODUCTOS = "/api/productos";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/800x500/111528/f5be4f?text=Gran+Tesoro";

let productoActual = null;

// =====================================================
// IDENTIFICADOR DEL PRODUCTO
// =====================================================

const productoId =
    document.body.dataset.productoId;

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

const estadoCarga =
    document.getElementById("estadoCarga");

const contenidoFormulario =
    document.getElementById("contenidoFormulario");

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

const botonCancelar =
    document.getElementById("botonCancelar");

const enlaceVolverDetalle =
    document.getElementById("enlaceVolverDetalle");

const mensajeErrorGeneral =
    document.getElementById("mensajeErrorGeneral");

const mensajeExito =
    document.getElementById("mensajeExito");

const mensajeAdvertencia =
    document.getElementById("mensajeAdvertencia");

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

const vistaPreviaEstado =
    document.getElementById("vistaPreviaEstado");

// =====================================================
// INICIO
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    iniciarPagina
);

async function iniciarPagina() {

    registrarEventos();

    if (!esIdentificadorValido(productoId)) {

        ocultarCarga();

        mostrarErrorGeneral(
            "El identificador del producto no es válido."
        );

        return;
    }

    enlaceVolverDetalle.href =
        `/productos/${productoId}`;

    botonCancelar.href =
        `/productos/${productoId}`;

    const sesion =
        obtenerSesion();

    if (!sesion) {

        ocultarCarga();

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

    await cargarProducto(sesion);
}

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    formulario.addEventListener(
        "submit",
        actualizarProducto
    );

    nombre.addEventListener(
        "input",
        () => {

            limpiarErrorCampo(
                nombre,
                errorNombre
            );

            actualizarContadores();
            actualizarVistaPrevia();
        }
    );

    descripcion.addEventListener(
        "input",
        () => {

            limpiarErrorCampo(
                descripcion,
                errorDescripcion
            );

            actualizarContadores();
            actualizarVistaPrevia();
        }
    );

    imagenUrl.addEventListener(
        "input",
        () => {

            limpiarErrorCampo(
                imagenUrl,
                errorImagenUrl
            );

            actualizarContadores();
            actualizarVistaPrevia();
        }
    );

    cantidadDisponible.addEventListener(
        "input",
        () => {

            limpiarErrorCampo(
                cantidadDisponible,
                errorCantidad
            );

            actualizarVistaPrevia();
        }
    );

    vistaPreviaImagen.addEventListener(
        "error",
        usarImagenPredeterminada
    );
}

// =====================================================
// CARGAR PRODUCTO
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
                    "Authorization":
                        `Bearer ${sesion.token}`,
                    "X-Usuario-Id":
                        sesion.usuarioId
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

        productoActual =
            await respuesta.json();

        llenarFormulario(productoActual);

        validarPermisosEdicion(
            productoActual,
            sesion.usuarioId
        );

        contenidoFormulario.classList.remove(
            "oculto"
        );

    } catch (error) {

        console.error(
            "Error al consultar el producto:",
            error
        );

        mostrarErrorGeneral(
            error.message ||
            "No fue posible cargar el producto."
        );

    } finally {

        ocultarCarga();
    }
}

// =====================================================
// LLENAR FORMULARIO
// =====================================================

function llenarFormulario(producto) {

    nombre.value =
        producto.nombre || "";

    descripcion.value =
        producto.descripcion || "";

    imagenUrl.value =
        producto.imagenUrl || "";

    cantidadDisponible.value =
        producto.cantidadDisponible ?? 1;

    vistaPreviaEstado.textContent =
        obtenerTextoEstado(producto.estado);

    vistaPreviaEstado.className =
        `estado-producto ${obtenerClaseEstado(producto.estado)}`;

    actualizarContadores();
    actualizarVistaPrevia();
}

// =====================================================
// VALIDAR PERMISOS
// =====================================================

function validarPermisosEdicion(
    producto,
    usuarioId
) {

    const esPropietario =
        String(producto.propietarioId) ===
        String(usuarioId);

    const estaDisponible =
        producto.estado === "DISPONIBLE";

    if (!esPropietario) {

        deshabilitarFormulario();

        mostrarAdvertencia(
            "Este producto pertenece a otro usuario. " +
            "No tienes permisos para modificarlo."
        );

        return;
    }

    if (!estaDisponible) {

        deshabilitarFormulario();

        mostrarAdvertencia(
            "Este producto no puede editarse porque su estado es " +
            `"${obtenerTextoEstado(producto.estado)}".`
        );
    }
}

function deshabilitarFormulario() {

    nombre.disabled = true;
    descripcion.disabled = true;
    imagenUrl.disabled = true;
    cantidadDisponible.disabled = true;
    botonGuardar.disabled = true;
}

// =====================================================
// ACTUALIZAR PRODUCTO
// =====================================================

async function actualizarProducto(evento) {

    evento.preventDefault();

    ocultarMensajes();
    limpiarTodosLosErrores();

    if (!productoActual) {

        mostrarErrorGeneral(
            "No se cargó la información del producto."
        );

        return;
    }

    if (productoActual.estado !== "DISPONIBLE") {

        mostrarErrorGeneral(
            "Solo pueden editarse productos disponibles."
        );

        return;
    }

    if (!validarFormulario()) {

        mostrarErrorGeneral(
            "Revisa los campos marcados antes de continuar."
        );

        return;
    }

    const sesion =
        obtenerSesion();

    if (!sesion) {

        mostrarErrorGeneral(
            "No se encontró una sesión válida."
        );

        setTimeout(
            redirigirAlLogin,
            1500
        );

        return;
    }

    if (
        String(productoActual.propietarioId) !==
        String(sesion.usuarioId)
    ) {

        mostrarErrorGeneral(
            "No tienes permisos para modificar este producto."
        );

        return;
    }

    const productoActualizado = {

        nombre:
            nombre.value.trim(),

        descripcion:
            descripcion.value.trim(),

        imagenUrl:
            imagenUrl.value.trim() || null,

        cantidadDisponible:
            Number.parseInt(
                cantidadDisponible.value,
                10
            )
    };

    cambiarEstadoBoton(true);

    try {

        const respuesta = await fetch(
            `${API_PRODUCTOS}/${productoId}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "Authorization":
                        `Bearer ${sesion.token}`,
                    "X-Usuario-Id":
                        sesion.usuarioId
                },

                body: JSON.stringify(
                    productoActualizado
                )
            }
        );

        if (
            respuesta.status === 401 ||
            respuesta.status === 403
        ) {

            limpiarSesion();

            mostrarErrorGeneral(
                "Tu sesión expiró o no tienes permisos."
            );

            setTimeout(
                redirigirAlLogin,
                1500
            );

            return;
        }

        if (!respuesta.ok) {

            await procesarRespuestaConError(
                respuesta
            );

            return;
        }

        productoActual =
            await respuesta.json();

        llenarFormulario(
            productoActual
        );

        mostrarExito(
            `El producto "${productoActual.nombre}" ` +
            "se actualizó correctamente."
        );

        setTimeout(() => {

            window.location.href =
                `/productos/${productoId}`;

        }, 1400);

    } catch (error) {

        console.error(
            "Error al actualizar el producto:",
            error
        );

        mostrarErrorGeneral(
            "No fue posible conectar con el servidor."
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
        !esUrlValida(imagenValor)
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

function esUrlValida(valor) {

    try {

        const url =
            new URL(valor);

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

    elemento.classList.add(
        "invalido"
    );

    elementoError.textContent =
        mensaje;
}

function limpiarErrorCampo(
    elemento,
    elementoError
) {

    elemento.classList.remove(
        "invalido"
    );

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

async function procesarRespuestaConError(
    respuesta
) {

    let contenido = null;

    try {

        contenido =
            await respuesta.json();

    } catch (error) {

        console.warn(
            "El servidor no devolvió JSON."
        );
    }

    if (
        contenido &&
        typeof contenido === "object"
    ) {

        aplicarErroresValidacion(
            contenido
        );

        const mensaje =
            contenido.message ||
            contenido.mensaje ||
            contenido.error;

        if (mensaje) {

            mostrarErrorGeneral(
                mensaje
            );

            return;
        }
    }

    mostrarErrorGeneral(
        `No fue posible actualizar el producto. ` +
        `Código HTTP: ${respuesta.status}.`
    );
}

function aplicarErroresValidacion(
    contenido
) {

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

    const campos = {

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
                campos[campo];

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
        "La descripción del producto aparecerá aquí.";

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

    if (
        vistaPreviaImagen.src !==
        IMAGEN_PREDETERMINADA
    ) {

        vistaPreviaImagen.src =
            IMAGEN_PREDETERMINADA;
    }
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
        !esIdentificadorValido(usuarioId)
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

function esIdentificadorValido(valor) {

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
// ESTADOS
// =====================================================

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

// =====================================================
// MENSAJES Y CARGA
// =====================================================

function mostrarCarga() {

    estadoCarga.classList.remove(
        "oculto"
    );

    contenidoFormulario.classList.add(
        "oculto"
    );
}

function ocultarCarga() {

    estadoCarga.classList.add(
        "oculto"
    );
}

function mostrarErrorGeneral(mensaje) {

    mensajeErrorGeneral.textContent =
        mensaje;

    mensajeErrorGeneral.classList.remove(
        "oculto"
    );

    mensajeExito.classList.add(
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

    mensajeErrorGeneral.classList.add(
        "oculto"
    );

    mensajeExito.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function mostrarAdvertencia(mensaje) {

    mensajeAdvertencia.textContent =
        mensaje;

    mensajeAdvertencia.classList.remove(
        "oculto"
    );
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

    mensajeAdvertencia.textContent = "";
    mensajeAdvertencia.classList.add(
        "oculto"
    );
}

function cambiarEstadoBoton(
    guardando
) {

    botonGuardar.disabled =
        guardando;

    botonGuardar.textContent =
        guardando
            ? "Guardando cambios..."
            : "Guardar cambios";
}

// =====================================================
// MENSAJE DE ERROR DEL SERVIDOR
// =====================================================

async function obtenerMensajeError(
    respuesta
) {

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