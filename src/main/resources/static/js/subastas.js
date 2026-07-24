"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_SUBASTAS = "/api/subastas";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/900x600/111528/f5be4f?text=Gran+Tesoro";

let subastas = [];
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

    await cargarSubastas(sesion);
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
        async () => {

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

            await cargarSubastas(sesion);
        }
    );

    contenedorSubastas.addEventListener(
        "click",
        manejarAccionSubasta
    );
}

// =====================================================
// CARGAR SUBASTAS
// =====================================================

async function cargarSubastas(sesion) {

    mostrarCarga();
    ocultarError();
    detenerContadores();

    try {

        const respuesta = await fetch(
            API_SUBASTAS,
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

        subastas =
            obtenerListaSubastas(contenido);

        actualizarResumen();
        mostrarSubastasFiltradas();
        iniciarContadores();

    } catch (error) {

        console.error(
            "Error al consultar subastas:",
            error
        );

        subastas = [];

        actualizarResumen();
        mostrarEstadoVacio(
            "No fue posible cargar las subastas",
            error.message ||
            "Ocurrió un error al consultar el servidor."
        );

        mostrarError(
            error.message ||
            "No fue posible cargar las subastas."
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
// FILTROS
// =====================================================

function mostrarSubastasFiltradas() {

    const texto =
        buscarSubasta.value
            .trim()
            .toLowerCase();

    const estadoSeleccionado =
        filtroEstado.value;

    let resultado =
        subastas.filter(subasta => {

            const nombre =
                obtenerNombreProducto(subasta)
                    .toLowerCase();

            const descripcion =
                obtenerDescripcionProducto(subasta)
                    .toLowerCase();

            const estado =
                normalizarEstado(
                    obtenerEstadoSubasta(subasta)
                );

            const coincideTexto =
                nombre.includes(texto) ||
                descripcion.includes(texto);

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

        case "RECIENTES":

            return copia.sort(
                (a, b) =>
                    obtenerTiempoFecha(
                        b.fechaCreacion ||
                        b.fechaRegistro ||
                        b.fechaInicio
                    ) -
                    obtenerTiempoFecha(
                        a.fechaCreacion ||
                        a.fechaRegistro ||
                        a.fechaInicio
                    )
            );

        case "CIERRE_ASC":
        default:

            return copia.sort(
                (a, b) =>
                    obtenerTiempoFecha(
                        obtenerFechaCierre(a)
                    ) -
                    obtenerTiempoFecha(
                        obtenerFechaCierre(b)
                    )
            );
    }
}

// =====================================================
// RENDERIZAR SUBASTAS
// =====================================================

function renderizarSubastas(lista) {

    contenedorSubastas.innerHTML = "";

    if (lista.length === 0) {

        if (subastas.length === 0) {

            mostrarEstadoVacio(
                "No hay subastas disponibles",
                "Cuando se publiquen nuevas subastas " +
                "aparecerán en esta sección."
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

    const precioActual =
        obtenerPrecioActual(subasta);

    const precioInicial =
        obtenerPrecioInicial(subasta);

    const incremento =
        obtenerIncrementoMinimo(subasta);

    const totalPujasSubasta =
        obtenerTotalPujas(subasta);

    const textoBoton =
        estado === "ACTIVA"
            ? "Ver y pujar"
            : "Ver detalle";

    tarjeta.innerHTML = `
        <div class="tarjeta-subasta-imagen-contenedor">

            <img
                class="tarjeta-subasta-imagen"
                src="${escaparHtml(imagen)}"
                alt="Imagen de ${escaparHtml(nombre)}"
                loading="lazy"
            >

            <span class="
                etiqueta-estado-subasta
                ${obtenerClaseEstado(estado)}
            ">
                ${obtenerTextoEstado(estado)}
            </span>

        </div>

        <div class="tarjeta-subasta-contenido">

            <span class="subasta-identificador">
                Subasta #${escaparHtml(subasta.id)}
            </span>

            <h2>
                ${escaparHtml(nombre)}
            </h2>

            <p class="tarjeta-descripcion">
                ${escaparHtml(descripcion)}
            </p>

            <div class="precio-actual">

                <span>
                    ${
                        estado === "ACTIVA"
                            ? "Precio actual"
                            : "Precio de referencia"
                    }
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

                    <span>Total de pujas</span>

                    <strong>
                        ${totalPujasSubasta}
                    </strong>

                </div>

                <div class="dato-subasta">

                    <span>Fecha de cierre</span>

                    <strong>
                        ${formatearFechaCorta(
                            obtenerFechaCierre(subasta)
                        )}
                    </strong>

                </div>

            </div>

            <div
                class="contador-subasta"
                data-contador-subasta="${subasta.id}"
            >
                Calculando tiempo...
            </div>

            <div class="tarjeta-subasta-acciones">

                <button
                    type="button"
                    class="boton boton-principal"
                    data-accion="detalle"
                    data-subasta-id="${subasta.id}"
                >
                    ${textoBoton}
                </button>

            </div>

        </div>
    `;

    const elementoImagen =
        tarjeta.querySelector(
            ".tarjeta-subasta-imagen"
        );

    elementoImagen.addEventListener(
        "error",
        () => {

            elementoImagen.src =
                IMAGEN_PREDETERMINADA;
        },
        {
            once: true
        }
    );

    return tarjeta;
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

    if (!esIdentificadorValido(subastaId)) {
        return;
    }

    window.location.href =
        `/subastas/${subastaId}`;
}

// =====================================================
// RESUMEN
// =====================================================

function actualizarResumen() {

    totalSubastas.textContent =
        subastas.length;

    totalActivas.textContent =
        contarEstado("ACTIVA");

    totalProgramadas.textContent =
        contarEstado("PROGRAMADA");

    totalFinalizadas.textContent =
        contarEstado("FINALIZADA");
}

function contarEstado(estadoBuscado) {

    return subastas.filter(
        subasta =>
            normalizarEstado(
                obtenerEstadoSubasta(subasta)
            ) === estadoBuscado
    ).length;
}

// =====================================================
// CONTADORES DE TIEMPO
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

    if (intervaloContadores !== null) {

        window.clearInterval(
            intervaloContadores
        );

        intervaloContadores = null;
    }
}

function actualizarContadoresTiempo() {

    const elementos =
        document.querySelectorAll(
            "[data-contador-subasta]"
        );

    elementos.forEach(elemento => {

        const id =
            elemento.dataset.contadorSubasta;

        const subasta =
            subastas.find(
                item =>
                    String(item.id) ===
                    String(id)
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

    const tiempo =
        [
            String(horas).padStart(2, "0"),
            String(minutos).padStart(2, "0"),
            String(segundos).padStart(2, "0")
        ].join(":");

    return dias > 0
        ? `${dias}d ${tiempo}`
        : tiempo;
}

// =====================================================
// OBTENER DATOS DE LA SUBASTA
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

    return Number.isInteger(Number(valor))
        ? Number(valor)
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
        ACTIVA: "etiqueta-activa",
        PROGRAMADA: "etiqueta-programada",
        FINALIZADA: "etiqueta-finalizada",
        CANCELADA: "etiqueta-cancelada"
    };

    return clases[estado] ||
        "etiqueta-programada";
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

    const numero =
        convertirNumero(valor);

    return new Intl.NumberFormat(
        "es-MX",
        {
            style: "currency",
            currency: "MXN"
        }
    ).format(numero);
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
        : Number.MAX_SAFE_INTEGER;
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