"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_SUBASTAS = "/api/subastas";
const API_PUJAS = "/api/pujas";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/1000x700/111528/f5be4f?text=Gran+Tesoro";

let subastaActual = null;
let resultadoActual = null;
let pujasActuales = [];

// =====================================================
// IDENTIFICADOR
// =====================================================

const subastaId =
    document.body.dataset.subastaId;

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

const estadoCarga =
    document.getElementById("estadoCarga");

const contenidoResultado =
    document.getElementById("contenidoResultado");

const mensajeResultadoPendiente =
    document.getElementById("mensajeResultadoPendiente");

const mensajeError =
    document.getElementById("mensajeError");

const mensajeExito =
    document.getElementById("mensajeExito");

const enlaceVolverDetalle =
    document.getElementById("enlaceVolverDetalle");

const botonVerDetalle =
    document.getElementById("botonVerDetalle");

const resultadoImagen =
    document.getElementById("resultadoImagen");

const resultadoEstado =
    document.getElementById("resultadoEstado");

const resultadoIdentificador =
    document.getElementById("resultadoIdentificador");

const resultadoNombre =
    document.getElementById("resultadoNombre");

const resultadoDescripcion =
    document.getElementById("resultadoDescripcion");

const panelGanador =
    document.getElementById("panelGanador");

const etiquetaGanador =
    document.getElementById("etiquetaGanador");

const nombreGanador =
    document.getElementById("nombreGanador");

const precioFinal =
    document.getElementById("precioFinal");

const descripcionResultado =
    document.getElementById("descripcionResultado");

const resultadoPrecioInicial =
    document.getElementById("resultadoPrecioInicial");

const resultadoPrecioFinal =
    document.getElementById("resultadoPrecioFinal");

const resultadoIncremento =
    document.getElementById("resultadoIncremento");

const resultadoTotalPujas =
    document.getElementById("resultadoTotalPujas");

const resultadoFechaInicio =
    document.getElementById("resultadoFechaInicio");

const resultadoFechaCierre =
    document.getElementById("resultadoFechaCierre");

const resultadoVendedor =
    document.getElementById("resultadoVendedor");

const resultadoGanador =
    document.getElementById("resultadoGanador");

const totalPujasTexto =
    document.getElementById("totalPujasTexto");

const listaPujas =
    document.getElementById("listaPujas");

const historialVacio =
    document.getElementById("historialVacio");

// =====================================================
// INICIO
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    iniciarPagina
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

    enlaceVolverDetalle.href =
        `/subastas/${subastaId}`;

    botonVerDetalle.href =
        `/subastas/${subastaId}`;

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

    await cargarResultado(sesion);
}

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    resultadoImagen.addEventListener(
        "error",
        usarImagenPredeterminada
    );
}

// =====================================================
// CARGAR RESULTADO
// =====================================================

async function cargarResultado(sesion) {

    mostrarCarga();
    ocultarMensajes();

    try {

        /*
         * Primero se intenta consultar un endpoint
         * específico para el resultado.
         */
        const contenidoResultadoBackend =
            await consultarResultadoOpcional(
                sesion
            );

        /*
         * También se consulta el detalle general para
         * tener la información del producto y la subasta.
         */
        subastaActual =
            await consultarDetalleSubasta(
                sesion
            );

        resultadoActual =
            extraerResultado(
                contenidoResultadoBackend
            );

        pujasActuales =
            obtenerPujasIncluidas(
                resultadoActual
            );

        if (pujasActuales.length === 0) {

            pujasActuales =
                obtenerPujasIncluidas(
                    subastaActual
                );
        }

        if (pujasActuales.length === 0) {

            pujasActuales =
                await consultarPujasOpcionales(
                    sesion
                );
        }

        mostrarResultado();

        contenidoResultado.classList.remove(
            "oculto"
        );

    } catch (error) {

        console.error(
            "Error al consultar el resultado:",
            error
        );

        contenidoResultado.classList.add(
            "oculto"
        );

        mostrarError(
            error.message ||
            "No fue posible consultar el resultado."
        );

    } finally {

        ocultarCarga();
    }
}

async function consultarDetalleSubasta(
    sesion
) {

    const respuesta = await fetch(
        `${API_SUBASTAS}/${subastaId}`,
        {
            method: "GET",

            headers: crearHeadersSesion(
                sesion
            )
        }
    );

    validarAutorizacion(
        respuesta
    );

    if (respuesta.status === 404) {

        throw new Error(
            "La subasta solicitada no existe."
        );
    }

    if (!respuesta.ok) {

        throw new Error(
            await obtenerMensajeError(
                respuesta
            )
        );
    }

    const contenido =
        await respuesta.json();

    return extraerSubasta(
        contenido
    );
}

async function consultarResultadoOpcional(
    sesion
) {

    try {

        const respuesta = await fetch(
            `${API_SUBASTAS}/${subastaId}/resultado`,
            {
                method: "GET",

                headers: crearHeadersSesion(
                    sesion
                )
            }
        );

        validarAutorizacion(
            respuesta
        );

        if (
            respuesta.status === 404 ||
            respuesta.status === 405
        ) {
            return {};
        }

        if (!respuesta.ok) {

            console.warn(
                "No se pudo consultar el endpoint específico del resultado."
            );

            return {};
        }

        return await respuesta.json();

    } catch (error) {

        console.warn(
            "Se utilizará el detalle general para calcular el resultado:",
            error
        );

        return {};
    }
}

async function consultarPujasOpcionales(
    sesion
) {

    const rutas = [
        `${API_PUJAS}/subasta/${subastaId}`,
        `${API_SUBASTAS}/${subastaId}/pujas`
    ];

    for (const ruta of rutas) {

        try {

            const respuesta = await fetch(
                ruta,
                {
                    method: "GET",

                    headers:
                        crearHeadersSesion(
                            sesion
                        )
                }
            );

            validarAutorizacion(
                respuesta
            );

            if (respuesta.ok) {

                const contenido =
                    await respuesta.json();

                return extraerLista(
                    contenido
                );
            }

        } catch (error) {

            console.warn(
                `No fue posible consultar ${ruta}:`,
                error
            );
        }
    }

    return [];
}

// =====================================================
// MOSTRAR RESULTADO
// =====================================================

function mostrarResultado() {

    const estado =
        obtenerEstadoCalculado(
            subastaActual
        );

    const producto =
        obtenerProducto(
            subastaActual
        );

    const pujasOrdenadas =
        ordenarPujas(
            pujasActuales
        );

    const pujaGanadora =
        obtenerPujaGanadora(
            pujasOrdenadas
        );

    const ganador =
        obtenerGanador(
            resultadoActual,
            subastaActual,
            pujaGanadora
        );

    const precioInicial =
        obtenerPrecioInicial(
            subastaActual
        );

    const montoFinal =
        obtenerMontoFinal(
            resultadoActual,
            subastaActual,
            pujaGanadora
        );

    const totalPujas =
        pujasOrdenadas.length > 0
            ? pujasOrdenadas.length
            : obtenerTotalPujas(
                resultadoActual,
                subastaActual
            );

    resultadoImagen.src =
        obtenerImagenProducto(
            subastaActual
        );

    resultadoImagen.alt =
        `Imagen de ${obtenerNombreProducto(subastaActual)}`;

    resultadoEstado.textContent =
        obtenerTextoEstado(estado);

    resultadoEstado.className =
        `resultado-estado ${obtenerClaseEstado(estado)}`;

    resultadoIdentificador.textContent =
        `Subasta #${subastaActual.id ?? subastaId}`;

    resultadoNombre.textContent =
        obtenerNombreProducto(
            subastaActual
        );

    resultadoDescripcion.textContent =
        obtenerDescripcionProducto(
            subastaActual
        );

    resultadoPrecioInicial.textContent =
        formatearMoneda(
            precioInicial
        );

    resultadoPrecioFinal.textContent =
        formatearMoneda(
            montoFinal
        );

    resultadoIncremento.textContent =
        formatearMoneda(
            obtenerIncrementoMinimo(
                subastaActual
            )
        );

    resultadoTotalPujas.textContent =
        totalPujas;

    resultadoFechaInicio.textContent =
        formatearFecha(
            obtenerFechaInicio(
                subastaActual
            )
        );

    resultadoFechaCierre.textContent =
        formatearFecha(
            obtenerFechaCierre(
                subastaActual
            )
        );

    resultadoVendedor.textContent =
        obtenerNombreVendedor(
            subastaActual
        );

    configurarPanelGanador(
        estado,
        ganador,
        montoFinal,
        totalPujas
    );

    renderizarPujas(
        pujasOrdenadas
    );

    configurarResultadoPendiente(
        estado
    );

    void producto;
}

function configurarPanelGanador(
    estado,
    ganador,
    montoFinal,
    totalPujas
) {

    panelGanador.classList.remove(
        "resultado-sin-ganador"
    );

    if (
        estado !== "FINALIZADA" &&
        estado !== "CANCELADA"
    ) {

        etiquetaGanador.textContent =
            "Resultado provisional";

        nombreGanador.textContent =
            ganador ||
            "Aún sin definir";

        precioFinal.textContent =
            formatearMoneda(
                montoFinal
            );

        descripcionResultado.textContent =
            "El ganador definitivo se confirmará cuando finalice la subasta.";

        resultadoGanador.textContent =
            ganador ||
            "Aún sin definir";

        return;
    }

    if (
        estado === "CANCELADA"
    ) {

        panelGanador.classList.add(
            "resultado-sin-ganador"
        );

        etiquetaGanador.textContent =
            "Subasta cancelada";

        nombreGanador.textContent =
            "Sin ganador";

        precioFinal.textContent =
            formatearMoneda(
                montoFinal
            );

        descripcionResultado.textContent =
            "La subasta fue cancelada y no se asignó un ganador.";

        resultadoGanador.textContent =
            "Sin ganador";

        return;
    }

    if (
        !ganador ||
        totalPujas === 0
    ) {

        panelGanador.classList.add(
            "resultado-sin-ganador"
        );

        etiquetaGanador.textContent =
            "Subasta finalizada";

        nombreGanador.textContent =
            "Sin ganador";

        precioFinal.textContent =
            formatearMoneda(
                montoFinal
            );

        descripcionResultado.textContent =
            "La subasta terminó sin recibir pujas válidas.";

        resultadoGanador.textContent =
            "Sin ganador";

        return;
    }

    etiquetaGanador.textContent =
        "Ganador de la subasta";

    nombreGanador.textContent =
        ganador;

    precioFinal.textContent =
        formatearMoneda(
            montoFinal
        );

    descripcionResultado.textContent =
        "Esta fue la oferta más alta registrada al finalizar la subasta.";

    resultadoGanador.textContent =
        ganador;
}

function configurarResultadoPendiente(
    estado
) {

    if (
        estado === "ACTIVA" ||
        estado === "PROGRAMADA"
    ) {

        mensajeResultadoPendiente.classList.remove(
            "oculto"
        );

        return;
    }

    mensajeResultadoPendiente.classList.add(
        "oculto"
    );
}

// =====================================================
// HISTORIAL DE PUJAS
// =====================================================

function renderizarPujas(pujas) {

    listaPujas.innerHTML = "";

    const cantidad =
        pujas.length;

    totalPujasTexto.textContent =
        cantidad === 1
            ? "1 puja"
            : `${cantidad} pujas`;

    if (cantidad === 0) {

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

    pujas.forEach(
        (puja, indice) => {

            const elemento =
                document.createElement(
                    "article"
                );

            elemento.className =
                indice === 0
                    ? "puja-resultado ganadora"
                    : "puja-resultado";

            const nombre =
                obtenerNombrePostor(
                    puja
                );

            const monto =
                obtenerMontoPuja(
                    puja
                );

            const fecha =
                obtenerFechaPuja(
                    puja
                );

            elemento.innerHTML = `
                <span class="posicion-puja">
                    ${
                        indice === 0
                            ? "♛"
                            : `#${indice + 1}`
                    }
                </span>

                <div>

                    <span class="puja-usuario">
                        ${escaparHtml(nombre)}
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

function ordenarPujas(pujas) {

    return [...pujas].sort(
        (a, b) => {

            const diferenciaMonto =
                obtenerMontoPuja(b) -
                obtenerMontoPuja(a);

            if (diferenciaMonto !== 0) {
                return diferenciaMonto;
            }

            return (
                obtenerTiempoFecha(
                    obtenerFechaPuja(a)
                ) -
                obtenerTiempoFecha(
                    obtenerFechaPuja(b)
                )
            );
        }
    );
}

function obtenerPujaGanadora(
    pujasOrdenadas
) {

    return pujasOrdenadas.length > 0
        ? pujasOrdenadas[0]
        : null;
}

// =====================================================
// OBTENER DATOS DE LA SUBASTA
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
        subasta?.productoNombre ||
        subasta?.nombreProducto ||
        subasta?.nombre ||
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
        subasta?.productoDescripcion ||
        subasta?.descripcionProducto ||
        subasta?.descripcion ||
        "Producto sin descripción."
    );
}

function obtenerImagenProducto(subasta) {

    const producto =
        obtenerProducto(subasta);

    return (
        producto.imagenUrl ||
        subasta?.productoImagenUrl ||
        subasta?.imagenUrl ||
        IMAGEN_PREDETERMINADA
    );
}

function obtenerPrecioInicial(subasta) {

    return convertirNumero(
        subasta?.precioInicial
    );
}

function obtenerIncrementoMinimo(
    subasta
) {

    return convertirNumero(
        subasta?.incrementoMinimo ??
        subasta?.incremento ??
        0
    );
}

function obtenerFechaInicio(subasta) {

    return (
        subasta?.fechaInicio ||
        subasta?.inicio ||
        subasta?.fechaApertura
    );
}

function obtenerFechaCierre(subasta) {

    return (
        subasta?.fechaCierre ||
        subasta?.fechaFin ||
        subasta?.cierre
    );
}

function obtenerNombreVendedor(
    subasta
) {

    const vendedor =
        subasta?.vendedor ||
        subasta?.propietario ||
        subasta?.usuario ||
        {};

    const nombre =
        vendedor.username ||
        vendedor.nombre ||
        subasta?.vendedorNombre ||
        subasta?.propietarioNombre;

    if (nombre) {
        return String(nombre);
    }

    const producto =
        obtenerProducto(subasta);

    const id =
        subasta?.vendedorId ??
        subasta?.propietarioId ??
        producto.propietarioId;

    return esIdentificadorValido(id)
        ? `Usuario #${id}`
        : "No disponible";
}

// =====================================================
// GANADOR Y MONTO FINAL
// =====================================================

function obtenerGanador(
    resultado,
    subasta,
    pujaGanadora
) {

    const ganador =
        resultado?.ganador ||
        resultado?.usuarioGanador ||
        subasta?.ganador ||
        subasta?.usuarioGanador ||
        {};

    const nombre =
        ganador.username ||
        ganador.nombre ||
        resultado?.ganadorNombre ||
        resultado?.usernameGanador ||
        subasta?.ganadorNombre ||
        subasta?.usernameGanador;

    if (nombre) {
        return String(nombre);
    }

    if (pujaGanadora) {

        return obtenerNombrePostor(
            pujaGanadora
        );
    }

    const ganadorId =
        resultado?.ganadorId ??
        resultado?.usuarioGanadorId ??
        subasta?.ganadorId ??
        subasta?.usuarioGanadorId;

    return esIdentificadorValido(
        ganadorId
    )
        ? `Usuario #${ganadorId}`
        : null;
}

function obtenerMontoFinal(
    resultado,
    subasta,
    pujaGanadora
) {

    const valorBackend =
        resultado?.precioFinal ??
        resultado?.montoFinal ??
        resultado?.pujaGanadora ??
        subasta?.precioFinal ??
        subasta?.montoFinal ??
        subasta?.precioActual ??
        subasta?.montoActual;

    if (
        valorBackend !== null &&
        valorBackend !== undefined
    ) {

        return convertirNumero(
            valorBackend
        );
    }

    if (pujaGanadora) {

        return obtenerMontoPuja(
            pujaGanadora
        );
    }

    return obtenerPrecioInicial(
        subasta
    );
}

function obtenerTotalPujas(
    resultado,
    subasta
) {

    return convertirNumeroEntero(
        resultado?.totalPujas ??
        resultado?.cantidadPujas ??
        subasta?.totalPujas ??
        subasta?.cantidadPujas ??
        subasta?.numeroPujas ??
        0
    );
}

// =====================================================
// DATOS DE LAS PUJAS
// =====================================================

function obtenerPujasIncluidas(
    contenido
) {

    if (!contenido) {
        return [];
    }

    const posiblesListas = [
        contenido.pujas,
        contenido.historialPujas,
        contenido.ofertas,
        contenido.clasificacion
    ];

    return (
        posiblesListas.find(
            Array.isArray
        ) || []
    );
}

function obtenerMontoPuja(puja) {

    return convertirNumero(
        puja?.monto ??
        puja?.montoPuja ??
        puja?.cantidad ??
        puja?.oferta ??
        0
    );
}

function obtenerFechaPuja(puja) {

    return (
        puja?.fechaPuja ||
        puja?.fechaRegistro ||
        puja?.fechaCreacion ||
        puja?.createdAt
    );
}

function obtenerNombrePostor(puja) {

    const usuario =
        puja?.usuario ||
        puja?.postor ||
        puja?.pujador ||
        {};

    const nombre =
        usuario.username ||
        usuario.nombre ||
        puja?.username ||
        puja?.usuarioNombre ||
        puja?.postorNombre ||
        puja?.pujadorNombre;

    if (nombre) {
        return String(nombre);
    }

    const id =
        puja?.usuarioId ??
        puja?.postorId ??
        puja?.pujadorId;

    return esIdentificadorValido(id)
        ? `Usuario #${id}`
        : "Usuario";
}

// =====================================================
// ESTADO
// =====================================================

function obtenerEstadoCalculado(subasta) {

    const estadoBackend =
        normalizarEstado(
            subasta?.estado ||
            subasta?.estadoSubasta
        );

    if (estadoBackend === "CANCELADA") {
        return "CANCELADA";
    }

    if (estadoBackend === "FINALIZADA") {
        return "FINALIZADA";
    }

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

function extraerSubasta(contenido) {

    if (
        contenido &&
        typeof contenido === "object"
    ) {

        return (
            contenido.subasta ||
            contenido.data?.subasta ||
            contenido.data ||
            contenido.resultado?.subasta ||
            contenido
        );
    }

    return {};
}

function extraerResultado(contenido) {

    if (
        contenido &&
        typeof contenido === "object"
    ) {

        return (
            contenido.resultado ||
            contenido.data?.resultado ||
            contenido.data ||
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

function crearHeadersSesion(sesion) {

    return {
        "Accept": "application/json",

        "Authorization":
            `Bearer ${sesion.token}`,

        "X-Usuario-Id":
            sesion.usuarioId
    };
}

function validarAutorizacion(
    respuesta
) {

    if (
        respuesta.status !== 401 &&
        respuesta.status !== 403
    ) {
        return;
    }

    limpiarSesion();

    setTimeout(
        redirigirAlLogin,
        1500
    );

    throw new Error(
        "Tu sesión expiró o no tienes autorización."
    );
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
// CARGA Y MENSAJES
// =====================================================

function mostrarCarga() {

    estadoCarga.classList.remove(
        "oculto"
    );

    contenidoResultado.classList.add(
        "oculto"
    );

    mensajeResultadoPendiente.classList.add(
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

function ocultarMensajes() {

    mensajeError.textContent = "";

    mensajeError.classList.add(
        "oculto"
    );

    mensajeExito.textContent = "";

    mensajeExito.classList.add(
        "oculto"
    );
}

// =====================================================
// FORMATO Y UTILIDADES
// =====================================================

function usarImagenPredeterminada() {

    if (
        resultadoImagen.src !==
        IMAGEN_PREDETERMINADA
    ) {

        resultadoImagen.src =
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

function convertirNumeroEntero(valor) {

    const numero =
        Number(valor);

    return (
        Number.isInteger(numero) &&
        numero >= 0
    )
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