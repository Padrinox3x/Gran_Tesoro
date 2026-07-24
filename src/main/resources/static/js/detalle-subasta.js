"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_SUBASTAS = "/api/subastas";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/1000x700/111528/f5be4f?text=Gran+Tesoro";

let subastaActual = null;
let pujasActuales = [];
let intervaloContador = null;

// =====================================================
// IDENTIFICADOR DE LA SUBASTA
// =====================================================

const subastaId = document.body.dataset.subastaId;

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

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

const etiquetaPrecioActual =
    document.getElementById("etiquetaPrecioActual");

const detallePrecioActual =
    document.getElementById("detallePrecioActual");

const detallePrecioInformacion =
    document.getElementById("detallePrecioInformacion");

const contadorPrincipal =
    document.getElementById("contadorPrincipal");

const contadorEtiqueta =
    document.getElementById("contadorEtiqueta");

const contadorTiempo =
    document.getElementById("contadorTiempo");

const detallePrecioInicial =
    document.getElementById("detallePrecioInicial");

const detalleIncremento =
    document.getElementById("detalleIncremento");

const detalleFechaInicio =
    document.getElementById("detalleFechaInicio");

const detalleFechaCierre =
    document.getElementById("detalleFechaCierre");

const detalleTotalPujas =
    document.getElementById("detalleTotalPujas");

const detalleVendedor =
    document.getElementById("detalleVendedor");

const totalPujasTexto =
    document.getElementById("totalPujasTexto");

const listaPujas =
    document.getElementById("listaPujas");

const historialVacio =
    document.getElementById("historialVacio");

const formularioPuja =
    document.getElementById("formularioPuja");

const montoPuja =
    document.getElementById("montoPuja");

const errorMontoPuja =
    document.getElementById("errorMontoPuja");

const montoMinimoTexto =
    document.getElementById("montoMinimoTexto");

const botonPujar =
    document.getElementById("botonPujar");

const mensajeRestriccion =
    document.getElementById("mensajeRestriccion");

// =====================================================
// INICIO
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    iniciarPagina
);

window.addEventListener(
    "beforeunload",
    detenerContador
);

async function iniciarPagina() {

    registrarEventos();

    if (!esIdentificadorValido(subastaId)) {

        ocultarCarga();

        mostrarError(
            "El identificador de la subasta no es válido."
        );

        return;
    }

    const sesion = obtenerSesion();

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

    await cargarDetalleSubasta(sesion);
}

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    if (formularioPuja) {

        formularioPuja.addEventListener(
            "submit",
            realizarPuja
        );
    }

    if (montoPuja) {

        montoPuja.addEventListener(
            "input",
            limpiarErrorPuja
        );
    }

    if (detalleImagen) {

        detalleImagen.addEventListener(
            "error",
            usarImagenPredeterminada
        );
    }
}

// =====================================================
// CARGAR DETALLE DE LA SUBASTA
// =====================================================

async function cargarDetalleSubasta(sesion) {

    mostrarCarga();
    ocultarMensajes();
    detenerContador();

    try {

        const respuesta = await fetch(
            `${API_SUBASTAS}/${subastaId}`,
            {
                method: "GET",

                headers: construirHeaders(sesion)
            }
        );

        await validarRespuestaAutenticacion(
            respuesta
        );

        if (respuesta.status === 404) {

            throw new Error(
                "La subasta solicitada no existe."
            );
        }

        if (!respuesta.ok) {

            throw new Error(
                await obtenerMensajeError(respuesta)
            );
        }

        const contenido = await respuesta.json();

        subastaActual =
            extraerObjeto(contenido);

        pujasActuales =
            obtenerPujasIncluidas(subastaActual);

        /*
         * Si el endpoint de detalle no incluye las pujas,
         * se consultan mediante:
         *
         * GET /api/subastas/{subastaId}/pujas
         */
        if (pujasActuales.length === 0) {

            pujasActuales =
                await cargarHistorialPujas(
                    sesion
                );
        }

        mostrarSubasta(
            subastaActual,
            sesion
        );

        renderizarPujas(
            pujasActuales
        );

        contenidoDetalle?.classList.remove(
            "oculto"
        );

        iniciarContador();

    } catch (error) {

        console.error(
            "Error al cargar la subasta:",
            error
        );

        contenidoDetalle?.classList.add(
            "oculto"
        );

        mostrarError(
            error.message ||
            "No fue posible cargar la subasta."
        );

    } finally {

        ocultarCarga();
    }
}

// =====================================================
// CARGAR HISTORIAL DE PUJAS
// =====================================================

async function cargarHistorialPujas(sesion) {

    const respuesta = await fetch(
        `${API_SUBASTAS}/${subastaId}/pujas`,
        {
            method: "GET",

            headers: construirHeaders(sesion)
        }
    );

    await validarRespuestaAutenticacion(
        respuesta
    );

    if (!respuesta.ok) {

        throw new Error(
            await obtenerMensajeError(respuesta)
        );
    }

    const contenido = await respuesta.json();

    return extraerLista(contenido);
}

// =====================================================
// MOSTRAR INFORMACIÓN DE LA SUBASTA
// =====================================================

function mostrarSubasta(
    subasta,
    sesion
) {

    const estado =
        obtenerEstadoCalculado(subasta);

    const precioInicial =
        obtenerPrecioInicial(subasta);

    const precioActual =
        obtenerPrecioActual(
            subasta,
            pujasActuales
        );

    const incremento =
        obtenerIncrementoMinimo(subasta);

    const totalPujas =
        pujasActuales.length > 0
            ? pujasActuales.length
            : obtenerTotalPujas(subasta);

    if (detalleImagen) {

        detalleImagen.src =
            obtenerImagenProducto(subasta);

        detalleImagen.alt =
            `Imagen de ${obtenerNombreProducto(subasta)}`;
    }

    if (detalleEstado) {

        detalleEstado.textContent =
            obtenerTextoEstado(estado);

        detalleEstado.className =
            `detalle-estado ${obtenerClaseEstado(estado)}`;
    }

    if (detalleIdentificador) {

        detalleIdentificador.textContent =
            `Subasta #${subasta.id ?? subastaId}`;
    }

    if (detalleNombre) {

        detalleNombre.textContent =
            obtenerNombreProducto(subasta);
    }

    if (detalleDescripcion) {

        detalleDescripcion.textContent =
            obtenerDescripcionProducto(subasta);
    }

    if (etiquetaPrecioActual) {

        etiquetaPrecioActual.textContent =
            estado === "FINALIZADA"
                ? "Precio final"
                : estado === "PROGRAMADA"
                    ? "Precio inicial"
                    : "Precio actual";
    }

    if (detallePrecioActual) {

        detallePrecioActual.textContent =
            formatearMoneda(precioActual);
    }

    if (detallePrecioInformacion) {

        detallePrecioInformacion.textContent =
            `Precio inicial: ${formatearMoneda(precioInicial)}`;
    }

    if (detallePrecioInicial) {

        detallePrecioInicial.textContent =
            formatearMoneda(precioInicial);
    }

    if (detalleIncremento) {

        detalleIncremento.textContent =
            formatearMoneda(incremento);
    }

    if (detalleFechaInicio) {

        detalleFechaInicio.textContent =
            formatearFecha(
                obtenerFechaInicio(subasta)
            );
    }

    if (detalleFechaCierre) {

        detalleFechaCierre.textContent =
            formatearFecha(
                obtenerFechaCierre(subasta)
            );
    }

    if (detalleTotalPujas) {

        detalleTotalPujas.textContent =
            String(totalPujas);
    }

    if (detalleVendedor) {

        detalleVendedor.textContent =
            obtenerNombreVendedor(subasta);
    }

    if (totalPujasTexto) {

        totalPujasTexto.textContent =
            totalPujas === 1
                ? "1 puja"
                : `${totalPujas} pujas`;
    }

    configurarPanelPuja(
        subasta,
        sesion,
        estado,
        precioActual,
        incremento
    );

    actualizarContador();
}

// =====================================================
// CONFIGURACIÓN DEL PANEL DE PUJAS
// =====================================================

function configurarPanelPuja(
    subasta,
    sesion,
    estado,
    precioActual,
    incremento
) {

    if (
        !formularioPuja ||
        !mensajeRestriccion ||
        !montoPuja
    ) {
        return;
    }

    const vendedorId =
        obtenerVendedorId(subasta);

    const esVendedor =
        vendedorId !== null &&
        String(vendedorId) ===
        String(sesion.usuarioId);

    /*
     * Coincide con PujaService:
     *
     * pujaMinima = precioActual + incrementoMinimo
     */
    const pujaMinima =
        calcularPujaMinima(
            precioActual,
            incremento
        );

    montoPuja.min =
        pujaMinima.toFixed(2);

    montoPuja.placeholder =
        pujaMinima.toFixed(2);

    if (montoMinimoTexto) {

        montoMinimoTexto.textContent =
            `Puja mínima: ${formatearMoneda(pujaMinima)}`;
    }

    formularioPuja.classList.add(
        "oculto"
    );

    mensajeRestriccion.classList.remove(
        "oculto"
    );

    if (esVendedor) {

        mensajeRestriccion.textContent =
            "Eres el propietario de esta subasta. " +
            "No puedes realizar pujas sobre tu propia publicación.";

        return;
    }

    if (estado === "PROGRAMADA") {

        mensajeRestriccion.textContent =
            "La subasta todavía no comienza. " +
            "Podrás pujar cuando llegue la fecha de inicio.";

        return;
    }

    if (estado === "FINALIZADA") {

        mensajeRestriccion.textContent =
            "La subasta ha finalizado y ya no acepta nuevas pujas.";

        return;
    }

    if (estado === "CANCELADA") {

        mensajeRestriccion.textContent =
            "La subasta fue cancelada y no acepta nuevas pujas.";

        return;
    }

    formularioPuja.classList.remove(
        "oculto"
    );

    mensajeRestriccion.classList.add(
        "oculto"
    );
}

function calcularPujaMinima(
    precioActual,
    incremento
) {

    return redondearMoneda(
        convertirNumero(precioActual) +
        convertirNumero(incremento)
    );
}

// =====================================================
// REALIZAR PUJA
// =====================================================

async function realizarPuja(evento) {

    evento.preventDefault();

    ocultarMensajes();
    limpiarErrorPuja();

    if (!subastaActual) {

        mostrarError(
            "No se cargó la información de la subasta."
        );

        return;
    }

    const sesion = obtenerSesion();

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

    const estado =
        obtenerEstadoCalculado(
            subastaActual
        );

    if (estado !== "ACTIVA") {

        mostrarError(
            "La subasta no se encuentra activa."
        );

        return;
    }

    const vendedorId =
        obtenerVendedorId(
            subastaActual
        );

    if (
        vendedorId !== null &&
        String(vendedorId) ===
        String(sesion.usuarioId)
    ) {

        mostrarError(
            "No puedes pujar en tu propia subasta."
        );

        return;
    }

    const precioActual =
        obtenerPrecioActual(
            subastaActual,
            pujasActuales
        );

    const incremento =
        obtenerIncrementoMinimo(
            subastaActual
        );

    const pujaMinima =
        calcularPujaMinima(
            precioActual,
            incremento
        );

    const monto =
        Number(montoPuja?.value);

    if (
        !Number.isFinite(monto) ||
        monto <= 0
    ) {

        marcarErrorPuja(
            "Ingresa un monto válido."
        );

        return;
    }

    if (monto < pujaMinima) {

        marcarErrorPuja(
            `La puja mínima es ${formatearMoneda(pujaMinima)}.`
        );

        return;
    }

    /*
     * CrearPujaRequest solamente necesita el monto.
     *
     * El subastaId se envía en la URL.
     * El usuarioId se envía en X-Usuario-Id.
     */
    const solicitud = {
        monto: redondearMoneda(monto)
    };

    cambiarEstadoBotonPuja(true);

    try {

        /*
         * Ruta real de PujaController:
         *
         * POST /api/subastas/{subastaId}/pujas
         */
        const respuesta = await fetch(
            `${API_SUBASTAS}/${subastaId}/pujas`,
            {
                method: "POST",

                headers: {
                    ...construirHeaders(sesion),

                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify(
                    solicitud
                )
            }
        );

        await validarRespuestaAutenticacion(
            respuesta
        );

        if (!respuesta.ok) {

            throw new Error(
                await obtenerMensajeError(respuesta)
            );
        }

        const pujaCreada =
            await leerRespuestaOpcional(respuesta);

        if (montoPuja) {

            montoPuja.value = "";
        }

        mostrarExito(
            "Tu puja se registró correctamente."
        );

        /*
         * Agrega temporalmente la respuesta y después
         * vuelve a consultar el backend.
         */
        if (
            pujaCreada &&
            typeof pujaCreada === "object"
        ) {

            pujasActuales.unshift(
                pujaCreada
            );
        }

        await cargarDetalleSubasta(
            sesion
        );

    } catch (error) {

        console.error(
            "Error al registrar la puja:",
            error
        );

        mostrarError(
            error.message ||
            "No fue posible registrar la puja."
        );

    } finally {

        cambiarEstadoBotonPuja(false);
    }
}

// =====================================================
// RENDERIZAR HISTORIAL DE PUJAS
// =====================================================

function renderizarPujas(pujas) {

    if (
        !listaPujas ||
        !historialVacio
    ) {
        return;
    }

    listaPujas.innerHTML = "";

    const listaOrdenada =
        Array.isArray(pujas)
            ? [...pujas].sort(
                (a, b) =>
                    obtenerMontoPuja(b) -
                    obtenerMontoPuja(a)
            )
            : [];

    if (listaOrdenada.length === 0) {

        listaPujas.classList.add(
            "oculto"
        );

        historialVacio.classList.remove(
            "oculto"
        );

        return;
    }

    historialVacio.classList.add(
        "oculto"
    );

    listaPujas.classList.remove(
        "oculto"
    );

    listaOrdenada.forEach(
        (puja, indice) => {

            const elemento =
                document.createElement(
                    "article"
                );

            elemento.className =
                "puja-item";

            const usuario =
                obtenerNombrePostor(puja);

            const fecha =
                obtenerFechaPuja(puja);

            const monto =
                obtenerMontoPuja(puja);

            elemento.innerHTML = `
                <div>
                    <span class="puja-usuario">
                        ${
                            indice === 0
                                ? "🏆 "
                                : ""
                        }
                        ${escaparHtml(usuario)}
                    </span>

                    <span class="puja-fecha">
                        ${escaparHtml(formatearFecha(fecha))}
                    </span>
                </div>

                <strong class="puja-monto">
                    ${formatearMoneda(monto)}
                </strong>
            `;

            listaPujas.appendChild(
                elemento
            );
        }
    );
}

// =====================================================
// CONTADOR
// =====================================================

function iniciarContador() {

    detenerContador();

    actualizarContador();

    intervaloContador =
        window.setInterval(
            actualizarContador,
            1000
        );
}

function detenerContador() {

    if (intervaloContador !== null) {

        window.clearInterval(
            intervaloContador
        );

        intervaloContador = null;
    }
}

function actualizarContador() {

    if (!subastaActual) {
        return;
    }

    const ahora = new Date();

    const inicio =
        convertirAFecha(
            obtenerFechaInicio(
                subastaActual
            )
        );

    const cierre =
        convertirAFecha(
            obtenerFechaCierre(
                subastaActual
            )
        );

    const estado =
        obtenerEstadoCalculado(
            subastaActual
        );

    if (contadorPrincipal) {

        contadorPrincipal.className =
            "contador-principal";
    }

    if (estado === "CANCELADA") {

        establecerContador(
            "Estado",
            "Subasta cancelada",
            "cancelada"
        );

        return;
    }

    if (
        estado === "FINALIZADA" ||
        !cierre
    ) {

        establecerContador(
            "Estado",
            estado === "FINALIZADA"
                ? "Subasta finalizada"
                : "Tiempo no disponible",
            "finalizada"
        );

        detenerContador();

        return;
    }

    if (
        inicio &&
        inicio.getTime() >
        ahora.getTime()
    ) {

        establecerContador(
            "Comienza en",
            formatearTiempoRestante(
                inicio.getTime() -
                ahora.getTime()
            )
        );

        return;
    }

    establecerContador(
        "Finaliza en",
        formatearTiempoRestante(
            cierre.getTime() -
            ahora.getTime()
        )
    );

    if (
        cierre.getTime() <=
        ahora.getTime()
    ) {

        detenerContador();

        const sesion = obtenerSesion();

        if (sesion) {

            cargarDetalleSubasta(
                sesion
            );
        }
    }
}

function establecerContador(
    etiqueta,
    tiempo,
    clase = null
) {

    if (contadorEtiqueta) {

        contadorEtiqueta.textContent =
            etiqueta;
    }

    if (contadorTiempo) {

        contadorTiempo.textContent =
            tiempo;
    }

    if (
        clase &&
        contadorPrincipal
    ) {

        contadorPrincipal.classList.add(
            clase
        );
    }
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

    const reloj = [
        String(horas).padStart(2, "0"),
        String(minutos).padStart(2, "0"),
        String(segundos).padStart(2, "0")
    ].join(":");

    return dias > 0
        ? `${dias}d ${reloj}`
        : reloj;
}

// =====================================================
// DATOS DE PRODUCTO Y SUBASTA
// =====================================================

function obtenerProducto(subasta) {

    return (
        subasta?.producto ||
        subasta?.productoResponse ||
        subasta?.detalleProducto ||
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

function obtenerDescripcionProducto(
    subasta
) {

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
        producto.urlImagen ||
        subasta.productoImagenUrl ||
        subasta.imagenUrl ||
        subasta.urlImagen ||
        IMAGEN_PREDETERMINADA
    );
}

function obtenerPrecioInicial(subasta) {

    return convertirNumero(
        subasta.precioInicial
    );
}

function obtenerPrecioActual(
    subasta,
    pujas
) {

    const valorBackend =
        subasta.precioActual ??
        subasta.montoActual ??
        subasta.pujaActual ??
        subasta.precioFinal;

    if (
        valorBackend !== null &&
        valorBackend !== undefined
    ) {

        return convertirNumero(
            valorBackend
        );
    }

    if (
        Array.isArray(pujas) &&
        pujas.length > 0
    ) {

        return Math.max(
            ...pujas.map(
                obtenerMontoPuja
            )
        );
    }

    return obtenerPrecioInicial(
        subasta
    );
}

function obtenerIncrementoMinimo(
    subasta
) {

    return convertirNumero(
        subasta.incrementoMinimo ??
        subasta.incremento ??
        0
    );
}

function obtenerTotalPujas(subasta) {

    return convertirNumeroEntero(
        subasta.totalPujas ??
        subasta.cantidadPujas ??
        subasta.numeroPujas ??
        0
    );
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

function obtenerVendedorId(subasta) {

    const producto =
        obtenerProducto(subasta);

    const valor =
        subasta.vendedorId ??
        subasta.propietarioId ??
        subasta.usuarioId ??
        producto.propietarioId ??
        producto.usuarioId;

    return esIdentificadorValido(valor)
        ? String(valor)
        : null;
}

function obtenerNombreVendedor(subasta) {

    const vendedor =
        subasta.vendedor ||
        subasta.propietario ||
        subasta.usuario ||
        {};

    const nombre =
        vendedor.username ||
        vendedor.nombre ||
        subasta.vendedorNombre ||
        subasta.propietarioNombre;

    if (nombre) {
        return String(nombre);
    }

    const vendedorId =
        obtenerVendedorId(subasta);

    return vendedorId
        ? `Usuario #${vendedorId}`
        : "No disponible";
}

function obtenerPujasIncluidas(subasta) {

    const posiblesListas = [
        subasta?.pujas,
        subasta?.historialPujas,
        subasta?.ofertas
    ];

    return (
        posiblesListas.find(
            Array.isArray
        ) || []
    );
}

// =====================================================
// DATOS DE PUJAS
// =====================================================

function obtenerMontoPuja(puja) {

    return convertirNumero(
        puja.monto ??
        puja.montoPuja ??
        puja.cantidad ??
        puja.oferta ??
        0
    );
}

function obtenerFechaPuja(puja) {

    return (
        puja.fechaPuja ||
        puja.fechaRegistro ||
        puja.fechaCreacion ||
        puja.createdAt
    );
}

function obtenerNombrePostor(puja) {

    const usuario =
        puja.usuario ||
        puja.postor ||
        puja.pujador ||
        {};

    const nombre =
        usuario.username ||
        usuario.nombre ||
        puja.username ||
        puja.usuarioNombre ||
        puja.postorNombre ||
        puja.pujadorNombre;

    if (nombre) {
        return String(nombre);
    }

    const id =
        puja.usuarioId ??
        puja.postorId ??
        puja.pujadorId;

    return esIdentificadorValido(id)
        ? `Usuario #${id}`
        : "Usuario";
}

// =====================================================
// ESTADOS
// =====================================================

function obtenerEstadoCalculado(subasta) {

    const estadoBackend =
        normalizarEstado(
            subasta.estado ||
            subasta.estadoSubasta
        );

    if (estadoBackend === "CANCELADA") {
        return "CANCELADA";
    }

    const ahora = new Date();

    const inicio =
        convertirAFecha(
            obtenerFechaInicio(subasta)
        );

    const cierre =
        convertirAFecha(
            obtenerFechaCierre(subasta)
        );

    if (
        cierre &&
        cierre.getTime() <=
        ahora.getTime()
    ) {
        return "FINALIZADA";
    }

    if (
        inicio &&
        inicio.getTime() >
        ahora.getTime()
    ) {
        return "PROGRAMADA";
    }

    if (estadoBackend === "FINALIZADA") {
        return "FINALIZADA";
    }

    return "ACTIVA";
}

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

    return equivalencias[valor] ||
        valor;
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

// =====================================================
// RESPUESTAS DEL BACKEND
// =====================================================

function construirHeaders(sesion) {

    return {
        "Accept": "application/json",

        "Authorization":
            `Bearer ${sesion.token}`,

        "X-Usuario-Id":
            String(sesion.usuarioId)
    };
}

async function validarRespuestaAutenticacion(
    respuesta
) {

    if (
        respuesta.status !== 401 &&
        respuesta.status !== 403
    ) {
        return;
    }

    const mensaje =
        await obtenerMensajeError(respuesta);

    /*
     * Se limpia la sesión cuando el backend indica que
     * el token ya no es válido.
     */
    limpiarSesion();

    setTimeout(
        redirigirAlLogin,
        1500
    );

    throw new Error(
        mensaje ||
        "Tu sesión expiró o no tienes autorización."
    );
}

function extraerObjeto(contenido) {

    if (
        contenido &&
        typeof contenido === "object"
    ) {

        return (
            contenido.subasta ||
            contenido.data ||
            contenido.resultado ||
            contenido
        );
    }

    return {};
}

function extraerLista(contenido) {

    if (Array.isArray(contenido)) {
        return contenido;
    }

    if (
        contenido &&
        Array.isArray(contenido.pujas)
    ) {
        return contenido.pujas;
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

async function leerRespuestaOpcional(
    respuesta
) {

    const texto = await respuesta.text();

    if (!texto.trim()) {
        return null;
    }

    try {
        return JSON.parse(texto);

    } catch {
        return texto;
    }
}

async function obtenerMensajeError(
    respuesta
) {

    let texto = "";

    try {
        texto = await respuesta.text();

    } catch {
        return `Error HTTP ${respuesta.status}`;
    }

    if (!texto.trim()) {
        return `Error HTTP ${respuesta.status}`;
    }

    try {

        const contenido =
            JSON.parse(texto);

        const errores =
            contenido.errores ||
            contenido.errors;

        if (
            errores &&
            typeof errores === "object"
        ) {

            const primerError =
                Object.values(errores)[0];

            if (primerError) {

                return Array.isArray(primerError)
                    ? primerError.join(", ")
                    : String(primerError);
            }
        }

        return (
            contenido.message ||
            contenido.mensaje ||
            contenido.error ||
            contenido.detail ||
            texto
        );

    } catch {

        return texto;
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

    const numero = Number(valor);

    return (
        Number.isInteger(numero) &&
        numero > 0
    );
}

// =====================================================
// MENSAJES Y CARGA
// =====================================================

function mostrarCarga() {

    estadoCarga?.classList.remove(
        "oculto"
    );

    contenidoDetalle?.classList.add(
        "oculto"
    );
}

function ocultarCarga() {

    estadoCarga?.classList.add(
        "oculto"
    );
}

function mostrarError(mensaje) {

    if (!mensajeError) {
        return;
    }

    mensajeError.textContent =
        mensaje;

    mensajeError.classList.remove(
        "oculto"
    );

    mensajeExito?.classList.add(
        "oculto"
    );

    mensajeError.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function mostrarExito(mensaje) {

    if (!mensajeExito) {
        return;
    }

    mensajeExito.textContent =
        mensaje;

    mensajeExito.classList.remove(
        "oculto"
    );

    mensajeError?.classList.add(
        "oculto"
    );

    mensajeExito.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function ocultarMensajes() {

    if (mensajeError) {

        mensajeError.textContent = "";

        mensajeError.classList.add(
            "oculto"
        );
    }

    if (mensajeExito) {

        mensajeExito.textContent = "";

        mensajeExito.classList.add(
            "oculto"
        );
    }
}

function marcarErrorPuja(mensaje) {

    if (!montoPuja) {
        return;
    }

    montoPuja.classList.add(
        "invalido"
    );

    if (errorMontoPuja) {

        errorMontoPuja.textContent =
            mensaje;
    }

    montoPuja.focus();
}

function limpiarErrorPuja() {

    montoPuja?.classList.remove(
        "invalido"
    );

    if (errorMontoPuja) {

        errorMontoPuja.textContent = "";
    }
}

function cambiarEstadoBotonPuja(
    cargando
) {

    if (botonPujar) {

        botonPujar.disabled =
            cargando;

        botonPujar.textContent =
            cargando
                ? "Registrando puja..."
                : "Realizar puja";
    }

    if (montoPuja) {

        montoPuja.disabled =
            cargando;
    }
}

// =====================================================
// FORMATO Y UTILIDADES
// =====================================================

function usarImagenPredeterminada() {

    if (
        detalleImagen &&
        detalleImagen.src !==
        IMAGEN_PREDETERMINADA
    ) {

        detalleImagen.src =
            IMAGEN_PREDETERMINADA;
    }
}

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

function formatearFecha(valor) {

    const fecha =
        convertirAFecha(valor);

    if (!fecha) {
        return "Sin fecha";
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
    ).format(fecha);
}

function convertirAFecha(valor) {

    if (!valor) {
        return null;
    }

    const fecha = new Date(valor);

    return Number.isNaN(
        fecha.getTime()
    )
        ? null
        : fecha;
}

function convertirNumero(valor) {

    const numero = Number(valor);

    return Number.isFinite(numero)
        ? numero
        : 0;
}

function convertirNumeroEntero(valor) {

    const numero = Number(valor);

    return (
        Number.isInteger(numero) &&
        numero >= 0
    )
        ? numero
        : 0;
}

function redondearMoneda(valor) {

    return Math.round(
        (
            Number(valor) +
            Number.EPSILON
        ) * 100
    ) / 100;
}

function escaparHtml(valor) {

    return String(valor ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}