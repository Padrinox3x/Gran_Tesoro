"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_PRODUCTOS = "/api/productos";
const API_SUBASTAS = "/api/subastas";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/900x600/111528/f5be4f?text=Gran+Tesoro";

let productosDisponibles = [];

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

const estadoCarga =
    document.getElementById("estadoCarga");

const contenidoCrearSubasta =
    document.getElementById("contenidoCrearSubasta");

const formularioSubasta =
    document.getElementById("formularioSubasta");

const productoId =
    document.getElementById("productoId");

const precioInicial =
    document.getElementById("precioInicial");

const incrementoMinimo =
    document.getElementById("incrementoMinimo");

const fechaInicio =
    document.getElementById("fechaInicio");

const fechaCierre =
    document.getElementById("fechaCierre");

const botonCrearSubasta =
    document.getElementById("botonCrearSubasta");

const mensajeErrorGeneral =
    document.getElementById("mensajeErrorGeneral");

const mensajeExito =
    document.getElementById("mensajeExito");

const mensajeSinProductos =
    document.getElementById("mensajeSinProductos");

const errorProducto =
    document.getElementById("errorProducto");

const errorPrecioInicial =
    document.getElementById("errorPrecioInicial");

const errorIncrementoMinimo =
    document.getElementById("errorIncrementoMinimo");

const errorFechaInicio =
    document.getElementById("errorFechaInicio");

const errorFechaCierre =
    document.getElementById("errorFechaCierre");

const indicadorEstadoFormulario =
    document.getElementById("indicadorEstadoFormulario");

const textoDuracion =
    document.getElementById("textoDuracion");

const vistaPreviaImagen =
    document.getElementById("vistaPreviaImagen");

const vistaPreviaEstado =
    document.getElementById("vistaPreviaEstado");

const vistaPreviaProductoId =
    document.getElementById("vistaPreviaProductoId");

const vistaPreviaNombre =
    document.getElementById("vistaPreviaNombre");

const vistaPreviaDescripcion =
    document.getElementById("vistaPreviaDescripcion");

const vistaPreviaPrecio =
    document.getElementById("vistaPreviaPrecio");

const vistaPreviaIncremento =
    document.getElementById("vistaPreviaIncremento");

const vistaPreviaCierre =
    document.getElementById("vistaPreviaCierre");

const vistaPreviaDuracion =
    document.getElementById("vistaPreviaDuracion");

// =====================================================
// INICIO
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    iniciarPagina
);

async function iniciarPagina() {

    registrarEventos();
    configurarFechasIniciales();

    const sesion = obtenerSesion();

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

    await cargarProductosDisponibles(sesion);
}

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    formularioSubasta.addEventListener(
        "submit",
        crearSubasta
    );

    productoId.addEventListener(
        "change",
        () => {

            limpiarErrorCampo(
                productoId,
                errorProducto
            );

            actualizarVistaPrevia();
        }
    );

    precioInicial.addEventListener(
        "input",
        () => {

            limpiarErrorCampo(
                precioInicial,
                errorPrecioInicial
            );

            actualizarVistaPrevia();
        }
    );

    incrementoMinimo.addEventListener(
        "input",
        () => {

            limpiarErrorCampo(
                incrementoMinimo,
                errorIncrementoMinimo
            );

            actualizarVistaPrevia();
        }
    );

    fechaInicio.addEventListener(
        "change",
        () => {

            limpiarErrorCampo(
                fechaInicio,
                errorFechaInicio
            );

            asegurarCierrePosterior();
            actualizarEstadoProgramacion();
            actualizarDuracion();
            actualizarVistaPrevia();
        }
    );

    fechaCierre.addEventListener(
        "change",
        () => {

            limpiarErrorCampo(
                fechaCierre,
                errorFechaCierre
            );

            actualizarDuracion();
            actualizarVistaPrevia();
        }
    );

    vistaPreviaImagen.addEventListener(
        "error",
        usarImagenPredeterminada
    );
}

// =====================================================
// CARGAR PRODUCTOS
// =====================================================

async function cargarProductosDisponibles(sesion) {

    mostrarCarga();
    ocultarMensajes();

    try {

        const respuesta = await fetch(
            `${API_PRODUCTOS}/mis-productos`,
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

        if (!respuesta.ok) {

            throw new Error(
                await obtenerMensajeError(respuesta)
            );
        }

        const productos =
            await respuesta.json();

        productosDisponibles =
            Array.isArray(productos)
                ? productos.filter(
                    producto =>
                        producto.estado === "DISPONIBLE"
                )
                : [];

        llenarSelectorProductos();
        seleccionarProductoDesdeUrl();

        contenidoCrearSubasta.classList.remove(
            "oculto"
        );

        actualizarVistaPrevia();

    } catch (error) {

        console.error(
            "Error al consultar productos:",
            error
        );

        mostrarErrorGeneral(
            error.message ||
            "No fue posible consultar los productos."
        );

    } finally {

        ocultarCarga();
    }
}

function llenarSelectorProductos() {

    productoId.innerHTML = `
        <option value="">
            Selecciona un producto
        </option>
    `;

    if (productosDisponibles.length === 0) {

        productoId.disabled = true;
        botonCrearSubasta.disabled = true;

        mensajeSinProductos.classList.remove(
            "oculto"
        );

        return;
    }

    productoId.disabled = false;
    botonCrearSubasta.disabled = false;

    mensajeSinProductos.classList.add(
        "oculto"
    );

    productosDisponibles.forEach(producto => {

        const opcion =
            document.createElement("option");

        opcion.value =
            producto.id;

        opcion.textContent =
            `${producto.nombre} — Cantidad: ` +
            `${producto.cantidadDisponible}`;

        productoId.appendChild(opcion);
    });
}

function seleccionarProductoDesdeUrl() {

    const parametros =
        new URLSearchParams(
            window.location.search
        );

    const productoSeleccionado =
        parametros.get("productoId");

    if (!productoSeleccionado) {
        return;
    }

    const existe =
        productosDisponibles.some(
            producto =>
                String(producto.id) ===
                String(productoSeleccionado)
        );

    if (existe) {

        productoId.value =
            productoSeleccionado;
    }
}

// =====================================================
// CREAR SUBASTA
// =====================================================

async function crearSubasta(evento) {

    evento.preventDefault();

    ocultarMensajes();
    limpiarTodosLosErrores();

    if (!validarFormulario()) {

        mostrarErrorGeneral(
            "Revisa los campos marcados antes de publicar la subasta."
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

    const subasta = {

        productoId:
            Number(productoId.value),

        precioInicial:
            Number(precioInicial.value),

        incrementoMinimo:
            Number(incrementoMinimo.value),

        fechaInicio:
            fechaInicio.value,

        fechaCierre:
            fechaCierre.value
    };

    cambiarEstadoBoton(true);

    try {

        const respuesta = await fetch(
            API_SUBASTAS,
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

                body: JSON.stringify(subasta)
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

        const subastaCreada =
            await respuesta.json();

        mostrarExito(
            `La subasta #${subastaCreada.id} ` +
            "se creó correctamente."
        );

        deshabilitarFormulario();

        setTimeout(() => {

            window.location.href =
                `/subastas/${subastaCreada.id}`;

        }, 1500);

    } catch (error) {

        console.error(
            "Error al crear la subasta:",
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

    const productoSeleccionado =
        productosDisponibles.find(
            producto =>
                String(producto.id) ===
                String(productoId.value)
        );

    const precio =
        Number(precioInicial.value);

    const incremento =
        Number(incrementoMinimo.value);

    const inicio =
        obtenerFechaLocal(fechaInicio.value);

    const cierre =
        obtenerFechaLocal(fechaCierre.value);

    const ahora =
        new Date();

    if (!productoId.value) {

        marcarErrorCampo(
            productoId,
            errorProducto,
            "Selecciona un producto."
        );

        valido = false;

    } else if (!productoSeleccionado) {

        marcarErrorCampo(
            productoId,
            errorProducto,
            "El producto no está disponible."
        );

        valido = false;
    }

    if (
        !Number.isFinite(precio) ||
        precio <= 0
    ) {

        marcarErrorCampo(
            precioInicial,
            errorPrecioInicial,
            "El precio inicial debe ser mayor que cero."
        );

        valido = false;
    }

    if (
        !Number.isFinite(incremento) ||
        incremento <= 0
    ) {

        marcarErrorCampo(
            incrementoMinimo,
            errorIncrementoMinimo,
            "El incremento mínimo debe ser mayor que cero."
        );

        valido = false;
    }

    if (!inicio) {

        marcarErrorCampo(
            fechaInicio,
            errorFechaInicio,
            "Selecciona una fecha de inicio."
        );

        valido = false;

    } else if (
        inicio.getTime() <
        ahora.getTime() - 60000
    ) {

        marcarErrorCampo(
            fechaInicio,
            errorFechaInicio,
            "La fecha de inicio no puede estar en el pasado."
        );

        valido = false;
    }

    if (!cierre) {

        marcarErrorCampo(
            fechaCierre,
            errorFechaCierre,
            "Selecciona una fecha de cierre."
        );

        valido = false;

    } else if (
        cierre.getTime() <=
        ahora.getTime()
    ) {

        marcarErrorCampo(
            fechaCierre,
            errorFechaCierre,
            "La fecha de cierre debe ser futura."
        );

        valido = false;
    }

    if (
        inicio &&
        cierre &&
        cierre.getTime() <= inicio.getTime()
    ) {

        marcarErrorCampo(
            fechaCierre,
            errorFechaCierre,
            "La fecha de cierre debe ser posterior al inicio."
        );

        valido = false;
    }

    return valido;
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
        productoId,
        errorProducto
    );

    limpiarErrorCampo(
        precioInicial,
        errorPrecioInicial
    );

    limpiarErrorCampo(
        incrementoMinimo,
        errorIncrementoMinimo
    );

    limpiarErrorCampo(
        fechaInicio,
        errorFechaInicio
    );

    limpiarErrorCampo(
        fechaCierre,
        errorFechaCierre
    );
}

// =====================================================
// FECHAS
// =====================================================

function configurarFechasIniciales() {

    const ahora =
        new Date();

    const inicio =
        new Date(
            ahora.getTime() +
            5 * 60 * 1000
        );

    inicio.setSeconds(0, 0);

    const cierre =
        new Date(
            inicio.getTime() +
            24 * 60 * 60 * 1000
        );

    fechaInicio.min =
        convertirFechaParaInput(ahora);

    fechaCierre.min =
        convertirFechaParaInput(inicio);

    fechaInicio.value =
        convertirFechaParaInput(inicio);

    fechaCierre.value =
        convertirFechaParaInput(cierre);

    actualizarEstadoProgramacion();
    actualizarDuracion();
}

function asegurarCierrePosterior() {

    const inicio =
        obtenerFechaLocal(fechaInicio.value);

    const cierre =
        obtenerFechaLocal(fechaCierre.value);

    if (!inicio) {
        return;
    }

    fechaCierre.min =
        convertirFechaParaInput(inicio);

    if (
        !cierre ||
        cierre.getTime() <= inicio.getTime()
    ) {

        const nuevoCierre =
            new Date(
                inicio.getTime() +
                24 * 60 * 60 * 1000
            );

        fechaCierre.value =
            convertirFechaParaInput(
                nuevoCierre
            );
    }
}

function actualizarEstadoProgramacion() {

    const inicio =
        obtenerFechaLocal(fechaInicio.value);

    const ahora =
        new Date();

    const esProgramada =
        inicio &&
        inicio.getTime() >
        ahora.getTime() + 60000;

    const texto =
        esProgramada
            ? "Programada"
            : "Activa";

    indicadorEstadoFormulario.textContent =
        texto;

    indicadorEstadoFormulario.className =
        esProgramada
            ? "indicador indicador-programada"
            : "indicador indicador-activa";

    vistaPreviaEstado.textContent =
        texto;

    vistaPreviaEstado.className =
        esProgramada
            ? "estado-subasta estado-programada"
            : "estado-subasta estado-activa";
}

function actualizarDuracion() {

    const inicio =
        obtenerFechaLocal(fechaInicio.value);

    const cierre =
        obtenerFechaLocal(fechaCierre.value);

    if (
        !inicio ||
        !cierre ||
        cierre <= inicio
    ) {

        textoDuracion.textContent =
            "Sin definir";

        vistaPreviaDuracion.textContent =
            "Sin definir";

        return;
    }

    const diferencia =
        cierre.getTime() -
        inicio.getTime();

    const texto =
        formatearDuracion(diferencia);

    textoDuracion.textContent =
        texto;

    vistaPreviaDuracion.textContent =
        texto;
}

function obtenerFechaLocal(valor) {

    if (!valor) {
        return null;
    }

    const fecha =
        new Date(valor);

    if (
        Number.isNaN(
            fecha.getTime()
        )
    ) {
        return null;
    }

    return fecha;
}

function convertirFechaParaInput(fecha) {

    const desplazamiento =
        fecha.getTimezoneOffset() *
        60000;

    return new Date(
        fecha.getTime() -
        desplazamiento
    )
        .toISOString()
        .slice(0, 16);
}

function formatearDuracion(milisegundos) {

    const minutosTotales =
        Math.floor(
            milisegundos / 60000
        );

    const dias =
        Math.floor(
            minutosTotales / 1440
        );

    const horas =
        Math.floor(
            (minutosTotales % 1440) / 60
        );

    const minutos =
        minutosTotales % 60;

    const partes = [];

    if (dias > 0) {
        partes.push(
            `${dias} ${dias === 1 ? "día" : "días"}`
        );
    }

    if (horas > 0) {
        partes.push(
            `${horas} ${horas === 1 ? "hora" : "horas"}`
        );
    }

    if (
        minutos > 0 ||
        partes.length === 0
    ) {
        partes.push(
            `${minutos} ${minutos === 1 ? "minuto" : "minutos"}`
        );
    }

    return partes.join(", ");
}

// =====================================================
// VISTA PREVIA
// =====================================================

function actualizarVistaPrevia() {

    const producto =
        productosDisponibles.find(
            item =>
                String(item.id) ===
                String(productoId.value)
        );

    if (producto) {

        vistaPreviaProductoId.textContent =
            `Producto #${producto.id}`;

        vistaPreviaNombre.textContent =
            producto.nombre ||
            "Producto sin nombre";

        vistaPreviaDescripcion.textContent =
            producto.descripcion ||
            "Producto sin descripción.";

        vistaPreviaImagen.src =
            producto.imagenUrl ||
            IMAGEN_PREDETERMINADA;

    } else {

        vistaPreviaProductoId.textContent =
            "Producto sin seleccionar";

        vistaPreviaNombre.textContent =
            "Selecciona un producto";

        vistaPreviaDescripcion.textContent =
            "La información del producto seleccionado " +
            "aparecerá en este espacio.";

        vistaPreviaImagen.src =
            IMAGEN_PREDETERMINADA;
    }

    vistaPreviaPrecio.textContent =
        formatearMoneda(
            precioInicial.value
        );

    vistaPreviaIncremento.textContent =
        formatearMoneda(
            incrementoMinimo.value
        );

    const cierre =
        obtenerFechaLocal(
            fechaCierre.value
        );

    vistaPreviaCierre.textContent =
        cierre
            ? formatearFecha(cierre)
            : "Sin definir";

    actualizarEstadoProgramacion();
    actualizarDuracion();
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
            contenido.error ||
            contenido.detail;

        if (mensaje) {

            mostrarErrorGeneral(
                mensaje
            );

            return;
        }
    }

    mostrarErrorGeneral(
        `No fue posible crear la subasta. ` +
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

    if (!errores) {
        return;
    }

    const campos = {
        productoId: [
            productoId,
            errorProducto
        ],

        precioInicial: [
            precioInicial,
            errorPrecioInicial
        ],

        incrementoMinimo: [
            incrementoMinimo,
            errorIncrementoMinimo
        ],

        fechaInicio: [
            fechaInicio,
            errorFechaInicio
        ],

        fechaCierre: [
            fechaCierre,
            errorFechaCierre
        ]
    };

    if (Array.isArray(errores)) {

        errores.forEach(error => {

            const campo =
                error.field ||
                error.campo;

            const mensaje =
                error.defaultMessage ||
                error.message ||
                error.mensaje;

            if (
                campo &&
                campos[campo]
            ) {

                marcarErrorCampo(
                    campos[campo][0],
                    campos[campo][1],
                    mensaje
                );
            }
        });

        return;
    }

    if (
        typeof errores === "object"
    ) {

        Object.entries(errores).forEach(
            ([campo, mensaje]) => {

                if (!campos[campo]) {
                    return;
                }

                marcarErrorCampo(
                    campos[campo][0],
                    campos[campo][1],
                    Array.isArray(mensaje)
                        ? mensaje.join(", ")
                        : String(mensaje)
                );
            }
        );
    }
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
// ESTADOS VISUALES
// =====================================================

function mostrarCarga() {

    estadoCarga.classList.remove(
        "oculto"
    );

    contenidoCrearSubasta.classList.add(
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

function cambiarEstadoBoton(cargando) {

    botonCrearSubasta.disabled =
        cargando;

    botonCrearSubasta.textContent =
        cargando
            ? "Publicando..."
            : "Publicar subasta";
}

function deshabilitarFormulario() {

    productoId.disabled = true;
    precioInicial.disabled = true;
    incrementoMinimo.disabled = true;
    fechaInicio.disabled = true;
    fechaCierre.disabled = true;
    botonCrearSubasta.disabled = true;
}

// =====================================================
// FORMATO
// =====================================================

function formatearMoneda(valor) {

    const numero =
        Number(valor);

    if (
        !Number.isFinite(numero) ||
        numero < 0
    ) {
        return "$0.00";
    }

    return new Intl.NumberFormat(
        "es-MX",
        {
            style: "currency",
            currency: "MXN"
        }
    ).format(numero);
}

function formatearFecha(fecha) {

    return new Intl.DateTimeFormat(
        "es-MX",
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    ).format(fecha);
}

async function obtenerMensajeError(
    respuesta
) {

    try {

        const contenido =
            await respuesta.json();

        return contenido.message ||
            contenido.mensaje ||
            contenido.error ||
            contenido.detail ||
            `Error HTTP ${respuesta.status}`;

    } catch (error) {

        return `Error HTTP ${respuesta.status}`;
    }
}