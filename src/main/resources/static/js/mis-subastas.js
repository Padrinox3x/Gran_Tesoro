"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_MIS_SUBASTAS =
    "/api/subastas/mis-subastas";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/900x600/111528/f5be4f?text=Gran+Tesoro";

let misSubastas = [];
let intervaloContadores = null;

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

const contenedorSubastas =
    document.getElementById("contenedorSubastas");

const estadoCarga =
    document.getElementById("estadoCarga");

const estadoVacio =
    document.getElementById("estadoVacio");

const mensajeError =
    document.getElementById("mensajeError");

const buscarSubasta =
    document.getElementById("buscarSubasta");

const filtroEstado =
    document.getElementById("filtroEstado");

const ordenSubastas =
    document.getElementById("ordenSubastas");

const botonActualizar =
    document.getElementById("botonActualizar");

const totalSubastas =
    document.getElementById("totalSubastas");

const totalActivas =
    document.getElementById("totalActivas");

const totalProgramadas =
    document.getElementById("totalProgramadas");

const totalFinalizadas =
    document.getElementById("totalFinalizadas");

const totalCanceladas =
    document.getElementById("totalCanceladas");

// =====================================================
// INICIO
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    iniciarPagina
);

window.addEventListener(
    "beforeunload",
    detenerContadores
);

async function iniciarPagina() {

    registrarEventos();

    const sesion =
        obtenerSesion();

    if (!sesion) {

        ocultarCarga();

        mostrarError(
            "No se encontró una sesión válida. " +
            "Inicia sesión nuevamente."
        );

        setTimeout(
            redirigirAlLogin,
            1500
        );

        return;
    }

    await cargarMisSubastas(sesion);
}

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    buscarSubasta.addEventListener(
        "input",
        mostrarSubastasFiltradas
    );

    filtroEstado.addEventListener(
        "change",
        mostrarSubastasFiltradas
    );

    ordenSubastas.addEventListener(
        "change",
        mostrarSubastasFiltradas
    );

    botonActualizar.addEventListener(
        "click",
        actualizarSubastas
    );

    contenedorSubastas.addEventListener(
        "click",
        manejarAccionSubasta
    );
}

async function actualizarSubastas() {

    const sesion =
        obtenerSesion();

    if (!sesion) {

        mostrarError(
            "No se encontró una sesión válida."
        );

        setTimeout(
            redirigirAlLogin,
            1500
        );

        return;
    }

    await cargarMisSubastas(sesion);
}

// =====================================================
// CONSULTAR MIS SUBASTAS
// =====================================================

async function cargarMisSubastas(sesion) {

    mostrarCarga();
    ocultarError();
    detenerContadores();

    try {

        const respuesta = await fetch(
            API_MIS_SUBASTAS,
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

        const contenido =
            await respuesta.json();

        misSubastas =
            obtenerListaSubastas(contenido);

        actualizarResumen();
        mostrarSubastasFiltradas();
        iniciarContadores();

    } catch (error) {

        console.error(
            "Error al consultar las subastas:",
            error
        );

        misSubastas = [];

        actualizarResumen();

        mostrarEstadoVacio(
            "No fue posible cargar tus subastas",
            error.message ||
            "Ocurrió un error al consultar el servidor."
        );

        mostrarError(
            error.message ||
            "No fue posible cargar tus subastas."
        );

    } finally {

        ocultarCarga();
    }
}

function obtenerListaSubastas(contenido) {

    if (Array.isArray(contenido)) {
        return contenido;
    }

    if (
        contenido &&
        Array.isArray(contenido.subastas)
    ) {
        return contenido.subastas;
    }

    if (
        contenido &&
        Array.isArray(contenido.content)
    ) {
        return contenido.content;
    }

    if (
        contenido &&
        Array.isArray(contenido.data)
    ) {
        return contenido.data;
    }

    return [];
}

// =====================================================
// FILTRAR Y ORDENAR
// =====================================================

function mostrarSubastasFiltradas() {

    const texto =
        buscarSubasta.value
            .trim()
            .toLowerCase();

    const estadoSeleccionado =
        filtroEstado.value;

    let resultado =
        misSubastas.filter(subasta => {

            const nombre =
                obtenerNombreProducto(subasta)
                    .toLowerCase();

            const descripcion =
                obtenerDescripcionProducto(subasta)
                    .toLowerCase();

            const identificador =
                String(subasta.id || "");

            const estado =
                normalizarEstado(
                    obtenerEstadoSubasta(subasta)
                );

            const coincideTexto =
                nombre.includes(texto) ||
                descripcion.includes(texto) ||
                identificador.includes(texto);

            const coincideEstado =
                estadoSeleccionado === "TODAS" ||
                estado === estadoSeleccionado;

            return (
                coincideTexto &&
                coincideEstado
            );
        });

    resultado =
        ordenarLista(resultado);

    renderizarSubastas(resultado);
}

function ordenarLista(lista) {

    const orden =
        ordenSubastas.value;

    const copia =
        [...lista];

    switch (orden) {

        case "CIERRE_ASC":

            return copia.sort(
                (a, b) =>
                    obtenerTiempoFecha(
                        obtenerFechaCierre(a)
                    ) -
                    obtenerTiempoFecha(
                        obtenerFechaCierre(b)
                    )
            );

        case "CIERRE_DESC":

            return copia.sort(
                (a, b) =>
                    obtenerTiempoFecha(
                        obtenerFechaCierre(b)
                    ) -
                    obtenerTiempoFecha(
                        obtenerFechaCierre(a)
                    )
            );

        case "PRECIO_DESC":

            return copia.sort(
                (a, b) =>
                    obtenerPrecioActual(b) -
                    obtenerPrecioActual(a)
            );

        case "PRECIO_ASC":

            return copia.sort(
                (a, b) =>
                    obtenerPrecioActual(a) -
                    obtenerPrecioActual(b)
            );

        case "PUJAS_DESC":

            return copia.sort(
                (a, b) =>
                    obtenerTotalPujas(b) -
                    obtenerTotalPujas(a)
            );

        case "RECIENTES":
        default:

            return copia.sort(
                (a, b) =>
                    obtenerTiempoFechaReciente(b) -
                    obtenerTiempoFechaReciente(a)
            );
    }
}

// =====================================================
// RENDERIZAR
// =====================================================

function renderizarSubastas(lista) {

    contenedorSubastas.innerHTML = "";

    if (lista.length === 0) {

        if (misSubastas.length === 0) {

            mostrarEstadoVacio(
                "Aún no tienes subastas",
                "Selecciona un producto disponible y " +
                "publícalo para comenzar a recibir pujas."
            );

        } else {

            mostrarEstadoVacio(
                "No se encontraron resultados",
                "Prueba con otra búsqueda, estado u orden."
            );
        }

        return;
    }

    estadoVacio.classList.add(
        "oculto"
    );

    contenedorSubastas.classList.remove(
        "oculto"
    );

    lista.forEach(subasta => {

        const tarjeta =
            crearTarjetaSubasta(subasta);

        contenedorSubastas.appendChild(
            tarjeta
        );
    });

    actualizarContadoresTiempo();
}

function crearTarjetaSubasta(subasta) {

    const tarjeta =
        document.createElement("article");

    tarjeta.className =
        "tarjeta-subasta";

    tarjeta.dataset.subastaId =
        subasta.id;

    const estado =
        normalizarEstado(
            obtenerEstadoSubasta(subasta)
        );

    const nombre =
        obtenerNombreProducto(subasta);

    const descripcion =
        obtenerDescripcionProducto(subasta);

    const imagen =
        obtenerImagenProducto(subasta);

    const precioInicial =
        obtenerPrecioInicial(subasta);

    const precioActual =
        obtenerPrecioActual(subasta);

    const incremento =
        obtenerIncrementoMinimo(subasta);

    const cantidadPujas =
        obtenerTotalPujas(subasta);

    const fechaInicio =
        obtenerFechaInicio(subasta);

    const fechaCierre =
        obtenerFechaCierre(subasta);

    const textoPrecio =
        estado === "ACTIVA"
            ? "Precio actual"
            : estado === "FINALIZADA"
                ? "Precio final"
                : "Precio inicial";

    const acciones =
        crearAccionesSubasta(
            subasta.id,
            estado
        );

    tarjeta.innerHTML = `
        <div class="tarjeta-imagen-contenedor">

            <img
                class="tarjeta-imagen"
                src="${escaparHtml(imagen)}"
                alt="Imagen de ${escaparHtml(nombre)}"
                loading="lazy"
            >

            <span class="
                estado-subasta
                ${obtenerClaseEstado(estado)}
            ">
                ${obtenerTextoEstado(estado)}
            </span>

        </div>

        <div class="tarjeta-contenido">

            <span class="subasta-identificador">
                Subasta #${escaparHtml(subasta.id)}
            </span>

            <h2>
                ${escaparHtml(nombre)}
            </h2>

            <p class="tarjeta-descripcion">
                ${escaparHtml(descripcion)}
            </p>

            <div class="precio-subasta">

                <span>
                    ${textoPrecio}
                </span>

                <strong>
                    ${formatearMoneda(precioActual)}
                </strong>

            </div>

            <div class="datos-subasta">

                <div class="dato-subasta">

                    <span>Precio inicial</span>

                    <strong>
                        ${formatearMoneda(precioInicial)}
                    </strong>

                </div>

                <div class="dato-subasta">

                    <span>Incremento mínimo</span>

                    <strong>
                        ${formatearMoneda(incremento)}
                    </strong>

                </div>

                <div class="dato-subasta">

                    <span>Pujas recibidas</span>

                    <strong>
                        ${cantidadPujas}
                    </strong>

                </div>

                <div class="dato-subasta">

                    <span>Fecha de inicio</span>

                    <strong>
                        ${formatearFechaCorta(fechaInicio)}
                    </strong>

                </div>

                <div class="dato-subasta">

                    <span>Fecha de cierre</span>

                    <strong>
                        ${formatearFechaCorta(fechaCierre)}
                    </strong>

                </div>

                <div class="dato-subasta">

                    <span>Estado</span>

                    <strong>
                        ${obtenerTextoEstado(estado)}
                    </strong>

                </div>

            </div>

            <div
                class="
                    contador-subasta
                    ${obtenerClaseContador(estado)}
                "
                data-contador-subasta="${subasta.id}"
            >
                Calculando tiempo...
            </div>

            <div class="tarjeta-acciones">
                ${acciones}
            </div>

        </div>
    `;

    const imagenElemento =
        tarjeta.querySelector(
            ".tarjeta-imagen"
        );

    imagenElemento.addEventListener(
        "error",
        () => {

            imagenElemento.src =
                IMAGEN_PREDETERMINADA;
        },
        {
            once: true
        }
    );

    return tarjeta;
}

function crearAccionesSubasta(
    subastaId,
    estado
) {

    const botonDetalle = `
        <button
            type="button"
            class="boton boton-principal"
            data-accion="detalle"
            data-subasta-id="${subastaId}"
        >
            Ver detalle
        </button>
    `;

    if (estado !== "FINALIZADA") {
        return botonDetalle;
    }

    return `
        ${botonDetalle}

        <button
            type="button"
            class="boton boton-secundario"
            data-accion="resultado"
            data-subasta-id="${subastaId}"
        >
            Ver resultado
        </button>
    `;
}

// =====================================================
// ACCIONES
// =====================================================

function manejarAccionSubasta(evento) {

    const boton =
        evento.target.closest(
            "[data-accion]"
        );

    if (!boton) {
        return;
    }

    const subastaId =
        boton.dataset.subastaId;

    const accion =
        boton.dataset.accion;

    if (!esIdentificadorValido(subastaId)) {
        return;
    }

    switch (accion) {

        case "detalle":

            window.location.href =
                `/subastas/${subastaId}`;

            break;

        case "resultado":

            window.location.href =
                `/subastas/${subastaId}/resultado`;

            break;
    }
}

// =====================================================
// RESUMEN
// =====================================================

function actualizarResumen() {

    totalSubastas.textContent =
        misSubastas.length;

    totalActivas.textContent =
        contarEstado("ACTIVA");

    totalProgramadas.textContent =
        contarEstado("PROGRAMADA");

    totalFinalizadas.textContent =
        contarEstado("FINALIZADA");

    totalCanceladas.textContent =
        contarEstado("CANCELADA");
}

function contarEstado(estadoBuscado) {

    return misSubastas.filter(
        subasta =>
            normalizarEstado(
                obtenerEstadoSubasta(subasta)
            ) === estadoBuscado
    ).length;
}

// =====================================================
// CONTADORES
// =====================================================

function iniciarContadores() {

    actualizarContadoresTiempo();

    intervaloContadores =
        window.setInterval(
            actualizarContadoresTiempo,
            1000
        );
}

function detenerContadores() {

    if (intervaloContadores === null) {
        return;
    }

    window.clearInterval(
        intervaloContadores
    );

    intervaloContadores = null;
}

function actualizarContadoresTiempo() {

    const elementos =
        document.querySelectorAll(
            "[data-contador-subasta]"
        );

    elementos.forEach(elemento => {

        const subastaId =
            elemento.dataset.contadorSubasta;

        const subasta =
            misSubastas.find(
                item =>
                    String(item.id) ===
                    String(subastaId)
            );

        if (!subasta) {
            return;
        }

        elemento.textContent =
            obtenerTextoContador(subasta);
    });
}

function obtenerTextoContador(subasta) {

    const ahora =
        new Date();

    const inicio =
        convertirAFecha(
            obtenerFechaInicio(subasta)
        );

    const cierre =
        convertirAFecha(
            obtenerFechaCierre(subasta)
        );

    const estado =
        normalizarEstado(
            obtenerEstadoSubasta(subasta)
        );

    if (estado === "CANCELADA") {
        return "Subasta cancelada";
    }

    if (
        estado === "FINALIZADA" ||
        (
            cierre &&
            cierre.getTime() <= ahora.getTime()
        )
    ) {
        return "Subasta finalizada";
    }

    if (
        inicio &&
        inicio.getTime() > ahora.getTime()
    ) {

        return (
            "Comienza en " +
            formatearTiempoRestante(
                inicio.getTime() -
                ahora.getTime()
            )
        );
    }

    if (cierre) {

        return (
            "Finaliza en " +
            formatearTiempoRestante(
                cierre.getTime() -
                ahora.getTime()
            )
        );
    }

    return "Tiempo no disponible";
}

function formatearTiempoRestante(
    milisegundos
) {

    if (milisegundos <= 0) {
        return "00:00:00";
    }

    const segundosTotales =
        Math.floor(
            milisegundos / 1000
        );

    const dias =
        Math.floor(
            segundosTotales / 86400
        );

    const horas =
        Math.floor(
            (segundosTotales % 86400) /
            3600
        );

    const minutos =
        Math.floor(
            (segundosTotales % 3600) /
            60
        );

    const segundos =
        segundosTotales % 60;

    const reloj =
        [
            String(horas).padStart(2, "0"),
            String(minutos).padStart(2, "0"),
            String(segundos).padStart(2, "0")
        ].join(":");

    return dias > 0
        ? `${dias}d ${reloj}`
        : reloj;
}

// =====================================================
// OBTENER DATOS
// =====================================================

function obtenerProducto(subasta) {

    return (
        subasta.producto ||
        subasta.productoResponse ||
        subasta.detalleProducto ||
        {}
    );
}

function obtenerNombreProducto(subasta) {

    const producto =
        obtenerProducto(subasta);

    return String(
        producto.nombre ||
        subasta.productoNombre ||
        subasta.nombreProducto ||
        subasta.nombre ||
        "Producto sin nombre"
    );
}

function obtenerDescripcionProducto(subasta) {

    const producto =
        obtenerProducto(subasta);

    return String(
        producto.descripcion ||
        subasta.productoDescripcion ||
        subasta.descripcionProducto ||
        subasta.descripcion ||
        "Producto sin descripción."
    );
}

function obtenerImagenProducto(subasta) {

    const producto =
        obtenerProducto(subasta);

    return (
        producto.imagenUrl ||
        subasta.productoImagenUrl ||
        subasta.imagenUrl ||
        IMAGEN_PREDETERMINADA
    );
}

function obtenerEstadoSubasta(subasta) {

    return (
        subasta.estado ||
        subasta.estadoSubasta ||
        "PROGRAMADA"
    );
}

function obtenerPrecioInicial(subasta) {

    return convertirNumero(
        subasta.precioInicial
    );
}

function obtenerPrecioActual(subasta) {

    return convertirNumero(
        subasta.precioActual ??
        subasta.montoActual ??
        subasta.pujaActual ??
        subasta.precioFinal ??
        subasta.precioInicial
    );
}

function obtenerIncrementoMinimo(subasta) {

    return convertirNumero(
        subasta.incrementoMinimo ??
        subasta.incremento ??
        0
    );
}

function obtenerTotalPujas(subasta) {

    const valor =
        subasta.totalPujas ??
        subasta.cantidadPujas ??
        subasta.numeroPujas ??
        (
            Array.isArray(subasta.pujas)
                ? subasta.pujas.length
                : 0
        );

    const numero =
        Number(valor);

    return (
        Number.isInteger(numero) &&
        numero >= 0
    )
        ? numero
        : 0;
}

function obtenerFechaInicio(subasta) {

    return (
        subasta.fechaInicio ||
        subasta.inicio ||
        subasta.fechaApertura
    );
}

function obtenerFechaCierre(subasta) {

    return (
        subasta.fechaCierre ||
        subasta.fechaFin ||
        subasta.cierre
    );
}

function obtenerTiempoFechaReciente(subasta) {

    return obtenerTiempoFecha(
        subasta.fechaCreacion ||
        subasta.fechaRegistro ||
        subasta.fechaInicio
    );
}

// =====================================================
// ESTADOS
// =====================================================

function normalizarEstado(estado) {

    const valor =
        String(estado || "")
            .trim()
            .toUpperCase();

    const equivalencias = {

        PENDIENTE: "PROGRAMADA",
        PROGRAMADO: "PROGRAMADA",
        PROGRAMADA: "PROGRAMADA",

        ACTIVO: "ACTIVA",
        ACTIVA: "ACTIVA",
        EN_CURSO: "ACTIVA",
        ABIERTA: "ACTIVA",

        FINALIZADO: "FINALIZADA",
        FINALIZADA: "FINALIZADA",
        CERRADA: "FINALIZADA",
        VENDIDA: "FINALIZADA",

        CANCELADO: "CANCELADA",
        CANCELADA: "CANCELADA"
    };

    return equivalencias[valor] || valor;
}

function obtenerTextoEstado(estado) {

    const estados = {
        ACTIVA: "Activa",
        PROGRAMADA: "Programada",
        FINALIZADA: "Finalizada",
        CANCELADA: "Cancelada"
    };

    return estados[estado] ||
        "Sin estado";
}

function obtenerClaseEstado(estado) {

    const clases = {
        ACTIVA: "estado-activa",
        PROGRAMADA: "estado-programada",
        FINALIZADA: "estado-finalizada",
        CANCELADA: "estado-cancelada"
    };

    return clases[estado] ||
        "estado-programada";
}

function obtenerClaseContador(estado) {

    if (estado === "FINALIZADA") {
        return "finalizada";
    }

    if (estado === "CANCELADA") {
        return "cancelada";
    }

    return "";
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

    contenedorSubastas.classList.add(
        "oculto"
    );

    estadoVacio.classList.add(
        "oculto"
    );

    botonActualizar.disabled = true;

    botonActualizar.textContent =
        "Actualizando...";
}

function ocultarCarga() {

    estadoCarga.classList.add(
        "oculto"
    );

    botonActualizar.disabled = false;

    botonActualizar.textContent =
        "↻ Actualizar";
}

function mostrarEstadoVacio(
    titulo,
    descripcion
) {

    const tituloElemento =
        estadoVacio.querySelector("h2");

    const descripcionElemento =
        estadoVacio.querySelector("p");

    tituloElemento.textContent =
        titulo;

    descripcionElemento.textContent =
        descripcion;

    contenedorSubastas.classList.add(
        "oculto"
    );

    estadoVacio.classList.remove(
        "oculto"
    );
}

function mostrarError(mensaje) {

    mensajeError.textContent =
        mensaje;

    mensajeError.classList.remove(
        "oculto"
    );

    mensajeError.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function ocultarError() {

    mensajeError.textContent = "";

    mensajeError.classList.add(
        "oculto"
    );
}

// =====================================================
// FORMATO Y UTILIDADES
// =====================================================

function formatearMoneda(valor) {

    return new Intl.NumberFormat(
        "es-MX",
        {
            style: "currency",
            currency: "MXN"
        }
    ).format(
        convertirNumero(valor)
    );
}

function formatearFechaCorta(valor) {

    const fecha =
        convertirAFecha(valor);

    if (!fecha) {
        return "Sin fecha";
    }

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

function convertirAFecha(valor) {

    if (!valor) {
        return null;
    }

    const fecha =
        new Date(valor);

    return Number.isNaN(
        fecha.getTime()
    )
        ? null
        : fecha;
}

function obtenerTiempoFecha(valor) {

    const fecha =
        convertirAFecha(valor);

    return fecha
        ? fecha.getTime()
        : 0;
}

function convertirNumero(valor) {

    const numero =
        Number(valor);

    return Number.isFinite(numero)
        ? numero
        : 0;
}

async function obtenerMensajeError(
    respuesta
) {

    try {

        const contenido =
            await respuesta.json();

        return (
            contenido.message ||
            contenido.mensaje ||
            contenido.error ||
            contenido.detail ||
            `Error HTTP ${respuesta.status}`
        );

    } catch (error) {

        return `Error HTTP ${respuesta.status}`;
    }
}

function escaparHtml(valor) {

    return String(valor ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}