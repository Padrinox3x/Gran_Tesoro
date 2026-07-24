"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_MIS_PUJAS =
    "/api/pujas/mis-pujas";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/900x600/111528/f5be4f?text=Gran+Tesoro";

let participaciones = [];
let intervaloContadores = null;

// =====================================================
// ELEMENTOS DEL DOM
// =====================================================

const contenedorPujas =
    document.getElementById("contenedorPujas");

const estadoCarga =
    document.getElementById("estadoCarga");

const estadoVacio =
    document.getElementById("estadoVacio");

const mensajeError =
    document.getElementById("mensajeError");

const buscarPuja =
    document.getElementById("buscarPuja");

const filtroEstado =
    document.getElementById("filtroEstado");

const ordenPujas =
    document.getElementById("ordenPujas");

const botonActualizar =
    document.getElementById("botonActualizar");

const totalParticipaciones =
    document.getElementById("totalParticipaciones");

const totalGanando =
    document.getElementById("totalGanando");

const totalSuperadas =
    document.getElementById("totalSuperadas");

const totalGanadas =
    document.getElementById("totalGanadas");

const totalPerdidas =
    document.getElementById("totalPerdidas");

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

    await cargarMisPujas(sesion);
}

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    buscarPuja.addEventListener(
        "input",
        mostrarPujasFiltradas
    );

    filtroEstado.addEventListener(
        "change",
        mostrarPujasFiltradas
    );

    ordenPujas.addEventListener(
        "change",
        mostrarPujasFiltradas
    );

    botonActualizar.addEventListener(
        "click",
        actualizarPujas
    );

    contenedorPujas.addEventListener(
        "click",
        manejarAccion
    );
}

async function actualizarPujas() {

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

    await cargarMisPujas(sesion);
}

// =====================================================
// CONSULTAR PUJAS
// =====================================================

async function cargarMisPujas(sesion) {

    mostrarCarga();
    ocultarError();
    detenerContadores();

    try {

        const respuesta = await fetch(
            API_MIS_PUJAS,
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

        const pujas =
            extraerLista(contenido);

        participaciones =
            agruparPujasPorSubasta(
                pujas,
                sesion.usuarioId
            );

        actualizarResumen();
        mostrarPujasFiltradas();
        iniciarContadores();

    } catch (error) {

        console.error(
            "Error al consultar las pujas:",
            error
        );

        participaciones = [];

        actualizarResumen();

        mostrarEstadoVacio(
            "No fue posible cargar tus pujas",
            error.message ||
            "Ocurrió un error al consultar el servidor."
        );

        mostrarError(
            error.message ||
            "No fue posible cargar tus pujas."
        );

    } finally {

        ocultarCarga();
    }
}

// =====================================================
// AGRUPAR PUJAS POR SUBASTA
// =====================================================

function agruparPujasPorSubasta(
    pujas,
    usuarioId
) {

    const grupos =
        new Map();

    pujas.forEach(puja => {

        const subasta =
            obtenerSubasta(puja);

        const subastaId =
            obtenerSubastaId(
                puja,
                subasta
            );

        if (!esIdentificadorValido(subastaId)) {
            return;
        }

        const clave =
            String(subastaId);

        if (!grupos.has(clave)) {

            grupos.set(
                clave,
                {
                    subastaId:
                        Number(subastaId),

                    subasta:
                        subasta,

                    pujasUsuario: []
                }
            );
        }

        const grupo =
            grupos.get(clave);

        grupo.pujasUsuario.push(
            puja
        );

        /*
         * Conserva el objeto de subasta que tenga
         * más información.
         */
        if (
            calcularNivelInformacion(subasta) >
            calcularNivelInformacion(grupo.subasta)
        ) {

            grupo.subasta =
                subasta;
        }
    });

    return Array.from(
        grupos.values()
    ).map(grupo => {

        const pujasOrdenadas =
            [...grupo.pujasUsuario].sort(
                (a, b) =>
                    obtenerMontoPuja(b) -
                    obtenerMontoPuja(a)
            );

        const mejorPuja =
            pujasOrdenadas[0] || {};

        const subasta =
            combinarDatosSubasta(
                grupo.subasta,
                mejorPuja
            );

        const miMejorOferta =
            obtenerMontoPuja(
                mejorPuja
            );

        const precioActual =
            obtenerPrecioActual(
                subasta,
                grupo.pujasUsuario
            );

        const estadoSubasta =
            obtenerEstadoCalculado(
                subasta
            );

        const estadoParticipacion =
            calcularEstadoParticipacion(
                subasta,
                estadoSubasta,
                miMejorOferta,
                precioActual,
                usuarioId,
                mejorPuja
            );

        return {
            subastaId:
                grupo.subastaId,

            subasta:
                subasta,

            pujasUsuario:
                grupo.pujasUsuario,

            mejorPuja:
                mejorPuja,

            miMejorOferta:
                miMejorOferta,

            precioActual:
                precioActual,

            estadoSubasta:
                estadoSubasta,

            estadoParticipacion:
                estadoParticipacion,

            fechaUltimaPuja:
                obtenerFechaPuja(
                    mejorPuja
                )
        };
    });
}

function calcularNivelInformacion(
    objeto
) {

    if (
        !objeto ||
        typeof objeto !== "object"
    ) {
        return 0;
    }

    return Object.values(objeto)
        .filter(valor =>
            valor !== null &&
            valor !== undefined &&
            valor !== ""
        )
        .length;
}

function combinarDatosSubasta(
    subasta,
    puja
) {

    return {
        ...puja,
        ...subasta,

        id:
            subasta.id ??
            puja.subastaId ??
            puja.idSubasta,

        producto:
            subasta.producto ??
            puja.producto ??
            puja.detalleProducto
    };
}

// =====================================================
// FILTRAR Y ORDENAR
// =====================================================

function mostrarPujasFiltradas() {

    const texto =
        buscarPuja.value
            .trim()
            .toLowerCase();

    const estadoSeleccionado =
        filtroEstado.value;

    let resultado =
        participaciones.filter(
            participacion => {

                const nombre =
                    obtenerNombreProducto(
                        participacion.subasta
                    ).toLowerCase();

                const descripcion =
                    obtenerDescripcionProducto(
                        participacion.subasta
                    ).toLowerCase();

                const identificador =
                    String(
                        participacion.subastaId
                    );

                const coincideBusqueda =
                    nombre.includes(texto) ||
                    descripcion.includes(texto) ||
                    identificador.includes(texto);

                const coincideEstado =
                    estadoSeleccionado === "TODAS" ||
                    participacion.estadoParticipacion ===
                    estadoSeleccionado;

                return (
                    coincideBusqueda &&
                    coincideEstado
                );
            }
        );

    resultado =
        ordenarParticipaciones(
            resultado
        );

    renderizarParticipaciones(
        resultado
    );
}

function ordenarParticipaciones(lista) {

    const orden =
        ordenPujas.value;

    const copia =
        [...lista];

    switch (orden) {

        case "CIERRE_ASC":

            return copia.sort(
                (a, b) =>
                    obtenerTiempoFecha(
                        obtenerFechaCierre(
                            a.subasta
                        )
                    ) -
                    obtenerTiempoFecha(
                        obtenerFechaCierre(
                            b.subasta
                        )
                    )
            );

        case "MONTO_DESC":

            return copia.sort(
                (a, b) =>
                    b.miMejorOferta -
                    a.miMejorOferta
            );

        case "MONTO_ASC":

            return copia.sort(
                (a, b) =>
                    a.miMejorOferta -
                    b.miMejorOferta
            );

        case "RECIENTES":
        default:

            return copia.sort(
                (a, b) =>
                    obtenerTiempoFecha(
                        b.fechaUltimaPuja
                    ) -
                    obtenerTiempoFecha(
                        a.fechaUltimaPuja
                    )
            );
    }
}

// =====================================================
// RENDERIZAR TARJETAS
// =====================================================

function renderizarParticipaciones(
    lista
) {

    contenedorPujas.innerHTML = "";

    if (lista.length === 0) {

        if (
            participaciones.length === 0
        ) {

            mostrarEstadoVacio(
                "Aún no has realizado pujas",
                "Explora las subastas disponibles y realiza " +
                "una oferta para comenzar a participar."
            );

        } else {

            mostrarEstadoVacio(
                "No se encontraron resultados",
                "Prueba con otra búsqueda o cambia el filtro."
            );
        }

        return;
    }

    estadoVacio.classList.add(
        "oculto"
    );

    contenedorPujas.classList.remove(
        "oculto"
    );

    lista.forEach(
        participacion => {

            const tarjeta =
                crearTarjetaPuja(
                    participacion
                );

            contenedorPujas.appendChild(
                tarjeta
            );
        }
    );

    actualizarContadoresTiempo();
}

function crearTarjetaPuja(
    participacion
) {

    const subasta =
        participacion.subasta;

    const estadoParticipacion =
        participacion.estadoParticipacion;

    const nombre =
        obtenerNombreProducto(
            subasta
        );

    const descripcion =
        obtenerDescripcionProducto(
            subasta
        );

    const imagen =
        obtenerImagenProducto(
            subasta
        );

    const incremento =
        obtenerIncrementoMinimo(
            subasta
        );

    const diferencia =
        Math.max(
            participacion.precioActual -
            participacion.miMejorOferta,
            0
        );

    const tarjeta =
        document.createElement(
            "article"
        );

    tarjeta.className =
        "tarjeta-puja";

    tarjeta.dataset.subastaId =
        participacion.subastaId;

    tarjeta.innerHTML = `
        <div class="tarjeta-imagen-contenedor">

            <img
                class="tarjeta-imagen"
                src="${escaparHtml(imagen)}"
                alt="Imagen de ${escaparHtml(nombre)}"
                loading="lazy"
            >

            <span class="
                estado-participacion
                ${obtenerClaseParticipacion(estadoParticipacion)}
            ">
                ${obtenerTextoParticipacion(estadoParticipacion)}
            </span>

            <span class="
                estado-subasta-mini
                ${obtenerClaseSubasta(participacion.estadoSubasta)}
            ">
                ${obtenerTextoSubasta(participacion.estadoSubasta)}
            </span>

        </div>

        <div class="tarjeta-contenido">

            <span class="subasta-identificador">
                Subasta #${participacion.subastaId}
            </span>

            <h2>
                ${escaparHtml(nombre)}
            </h2>

            <p class="tarjeta-descripcion">
                ${escaparHtml(descripcion)}
            </p>

            <div class="comparacion-ofertas">

                <div class="oferta-dato">

                    <span>Mi mejor oferta</span>

                    <strong class="mi-oferta">
                        ${formatearMoneda(
                            participacion.miMejorOferta
                        )}
                    </strong>

                </div>

                <div class="separador-oferta">
                    →
                </div>

                <div class="oferta-dato">

                    <span>Precio actual</span>

                    <strong>
                        ${formatearMoneda(
                            participacion.precioActual
                        )}
                    </strong>

                </div>

            </div>

            ${crearMensajeEstado(
                estadoParticipacion,
                diferencia,
                incremento
            )}

            <div class="datos-puja">

                <div class="dato-puja">

                    <span>Pujas realizadas</span>

                    <strong>
                        ${participacion.pujasUsuario.length}
                    </strong>

                </div>

                <div class="dato-puja">

                    <span>Incremento mínimo</span>

                    <strong>
                        ${formatearMoneda(incremento)}
                    </strong>

                </div>

                <div class="dato-puja">

                    <span>Última oferta</span>

                    <strong>
                        ${formatearFechaCorta(
                            participacion.fechaUltimaPuja
                        )}
                    </strong>

                </div>

                <div class="dato-puja">

                    <span>Fecha de cierre</span>

                    <strong>
                        ${formatearFechaCorta(
                            obtenerFechaCierre(subasta)
                        )}
                    </strong>

                </div>

            </div>

            <div
                class="
                    contador-puja
                    ${obtenerClaseContador(
                        participacion.estadoSubasta
                    )}
                "
                data-contador-subasta="${participacion.subastaId}"
            >
                Calculando tiempo...
            </div>

            <div class="tarjeta-acciones">

                <button
                    type="button"
                    class="boton boton-principal"
                    data-accion="detalle"
                    data-subasta-id="${participacion.subastaId}"
                >
                    ${
                        participacion.estadoSubasta === "ACTIVA"
                            ? "Ver y volver a pujar"
                            : "Ver detalle"
                    }
                </button>

                ${
                    participacion.estadoSubasta === "FINALIZADA"
                        ? `
                            <button
                                type="button"
                                class="boton boton-secundario"
                                data-accion="resultado"
                                data-subasta-id="${participacion.subastaId}"
                            >
                                Ver resultado
                            </button>
                        `
                        : ""
                }

            </div>

        </div>
    `;

    const elementoImagen =
        tarjeta.querySelector(
            ".tarjeta-imagen"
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

function crearMensajeEstado(
    estado,
    diferencia,
    incremento
) {

    switch (estado) {

        case "GANANDO":

            return `
                <div class="aviso-participacion aviso-ganando">
                    Actualmente tienes la oferta más alta.
                </div>
            `;

        case "SUPERADA":

            return `
                <div class="aviso-participacion aviso-superada">
                    Tu oferta fue superada por
                    <strong>
                        ${formatearMoneda(diferencia)}
                    </strong>.
                    La siguiente puja debe considerar el incremento
                    de ${formatearMoneda(incremento)}.
                </div>
            `;

        case "GANADA":

            return `
                <div class="aviso-participacion aviso-ganada">
                    Ganaste esta subasta con la oferta más alta.
                </div>
            `;

        case "PERDIDA":

            return `
                <div class="aviso-participacion aviso-perdida">
                    La subasta finalizó con una oferta superior a la tuya.
                </div>
            `;

        case "PROGRAMADA":

            return `
                <div class="aviso-participacion aviso-programada">
                    La subasta todavía no comienza.
                </div>
            `;

        case "CANCELADA":

            return `
                <div class="aviso-participacion aviso-cancelada">
                    Esta subasta fue cancelada.
                </div>
            `;

        default:

            return "";
    }
}

// =====================================================
// ACCIONES
// =====================================================

function manejarAccion(evento) {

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

    totalParticipaciones.textContent =
        participaciones.length;

    totalGanando.textContent =
        contarParticipaciones(
            "GANANDO"
        );

    totalSuperadas.textContent =
        contarParticipaciones(
            "SUPERADA"
        );

    totalGanadas.textContent =
        contarParticipaciones(
            "GANADA"
        );

    totalPerdidas.textContent =
        contarParticipaciones(
            "PERDIDA"
        );
}

function contarParticipaciones(
    estado
) {

    return participaciones.filter(
        participacion =>
            participacion.estadoParticipacion ===
            estado
    ).length;
}

// =====================================================
// ESTADO DE PARTICIPACIÓN
// =====================================================

function calcularEstadoParticipacion(
    subasta,
    estadoSubasta,
    miMejorOferta,
    precioActual,
    usuarioId,
    mejorPuja
) {

    if (
        estadoSubasta === "CANCELADA"
    ) {
        return "CANCELADA";
    }

    if (
        estadoSubasta === "PROGRAMADA"
    ) {
        return "PROGRAMADA";
    }

    const ganadorId =
        obtenerGanadorId(
            subasta
        );

    const mayorPostorId =
        obtenerMayorPostorId(
            subasta,
            mejorPuja
        );

    const esGanadoraExplicita =
        Boolean(
            mejorPuja.ganadora ??
            mejorPuja.esGanadora ??
            mejorPuja.pujaGanadora ??
            false
        );

    if (
        estadoSubasta === "FINALIZADA"
    ) {

        if (
            esGanadoraExplicita ||
            (
                ganadorId !== null &&
                String(ganadorId) ===
                String(usuarioId)
            )
        ) {
            return "GANADA";
        }

        return "PERDIDA";
    }

    if (
        mayorPostorId !== null
    ) {

        return (
            String(mayorPostorId) ===
            String(usuarioId)
        )
            ? "GANANDO"
            : "SUPERADA";
    }

    return (
        miMejorOferta >= precioActual
    )
        ? "GANANDO"
        : "SUPERADA";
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

        const participacion =
            participaciones.find(
                item =>
                    String(item.subastaId) ===
                    String(subastaId)
            );

        if (!participacion) {
            return;
        }

        elemento.textContent =
            obtenerTextoContador(
                participacion.subasta
            );
    });
}

function obtenerTextoContador(subasta) {

    const estado =
        obtenerEstadoCalculado(
            subasta
        );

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

    if (estado === "CANCELADA") {
        return "Subasta cancelada";
    }

    if (estado === "FINALIZADA") {
        return "Subasta finalizada";
    }

    if (
        inicio &&
        inicio.getTime() >
        ahora.getTime()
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
// DATOS DE PUJA
// =====================================================

function obtenerSubasta(puja) {

    return (
        puja.subasta ||
        puja.subastaResponse ||
        puja.detalleSubasta ||
        {}
    );
}

function obtenerSubastaId(
    puja,
    subasta
) {

    return (
        puja.subastaId ??
        puja.idSubasta ??
        subasta.id ??
        subasta.subastaId
    );
}

function obtenerMontoPuja(puja) {

    return convertirNumero(
        puja.monto ??
        puja.montoPuja ??
        puja.cantidad ??
        puja.oferta ??
        puja.miMejorOferta ??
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

// =====================================================
// DATOS DE SUBASTA Y PRODUCTO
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
        `Producto de la subasta #${subasta.id || ""}`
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
        "Producto publicado en la casa de subastas Gran Tesoro."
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

function obtenerPrecioActual(
    subasta,
    pujasUsuario
) {

    const precioBackend =
        subasta.precioActual ??
        subasta.montoActual ??
        subasta.pujaActual ??
        subasta.precioFinal;

    if (
        precioBackend !== null &&
        precioBackend !== undefined
    ) {

        return convertirNumero(
            precioBackend
        );
    }

    if (
        Array.isArray(pujasUsuario) &&
        pujasUsuario.length > 0
    ) {

        return Math.max(
            ...pujasUsuario.map(
                obtenerMontoPuja
            )
        );
    }

    return convertirNumero(
        subasta.precioInicial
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

function obtenerGanadorId(subasta) {

    const ganador =
        subasta.ganador ||
        subasta.usuarioGanador ||
        {};

    const valor =
        subasta.ganadorId ??
        subasta.usuarioGanadorId ??
        ganador.id ??
        ganador.usuarioId;

    return esIdentificadorValido(valor)
        ? String(valor)
        : null;
}

function obtenerMayorPostorId(
    subasta,
    mejorPuja
) {

    const mayorPostor =
        subasta.mayorPostor ||
        subasta.pujadorActual ||
        subasta.postorActual ||
        {};

    const valor =
        subasta.mayorPostorId ??
        subasta.pujadorActualId ??
        subasta.postorActualId ??
        subasta.usuarioMayorPujaId ??
        mayorPostor.id ??
        mayorPostor.usuarioId ??
        mejorPuja.mayorPostorId;

    return esIdentificadorValido(valor)
        ? String(valor)
        : null;
}

// =====================================================
// ESTADOS DE SUBASTA
// =====================================================

function obtenerEstadoCalculado(subasta) {

    const estadoBackend =
        normalizarEstadoSubasta(
            subasta.estado ||
            subasta.estadoSubasta
        );

    if (
        estadoBackend === "CANCELADA"
    ) {
        return "CANCELADA";
    }

    if (
        estadoBackend === "FINALIZADA"
    ) {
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

function normalizarEstadoSubasta(estado) {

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

function obtenerTextoParticipacion(
    estado
) {

    const estados = {
        GANANDO: "Ganando",
        SUPERADA: "Oferta superada",
        GANADA: "Subasta ganada",
        PERDIDA: "Subasta perdida",
        PROGRAMADA: "Programada",
        CANCELADA: "Cancelada"
    };

    return estados[estado] ||
        "Participando";
}

function obtenerClaseParticipacion(
    estado
) {

    const clases = {
        GANANDO: "participacion-ganando",
        SUPERADA: "participacion-superada",
        GANADA: "participacion-ganada",
        PERDIDA: "participacion-perdida",
        PROGRAMADA: "participacion-programada",
        CANCELADA: "participacion-cancelada"
    };

    return clases[estado] ||
        "participacion-programada";
}

function obtenerTextoSubasta(estado) {

    const estados = {
        ACTIVA: "Activa",
        PROGRAMADA: "Programada",
        FINALIZADA: "Finalizada",
        CANCELADA: "Cancelada"
    };

    return estados[estado] ||
        "Sin estado";
}

function obtenerClaseSubasta(estado) {

    const clases = {
        ACTIVA: "subasta-activa",
        PROGRAMADA: "subasta-programada",
        FINALIZADA: "subasta-finalizada",
        CANCELADA: "subasta-cancelada"
    };

    return clases[estado] ||
        "subasta-programada";
}

function obtenerClaseContador(estado) {

    if (estado === "FINALIZADA") {
        return "contador-finalizado";
    }

    if (estado === "CANCELADA") {
        return "contador-cancelado";
    }

    return "";
}

// =====================================================
// RESPUESTA DEL BACKEND
// =====================================================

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

    if (
        contenido?.data &&
        Array.isArray(contenido.data.pujas)
    ) {
        return contenido.data.pujas;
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

    contenedorPujas.classList.add(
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

    contenedorPujas.classList.add(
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
// FORMATO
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