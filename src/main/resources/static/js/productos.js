"use strict";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const API_PRODUCTOS = "/api/productos";

const IMAGEN_PREDETERMINADA =
    "https://placehold.co/800x500/111528/f5be4f?text=Gran+Tesoro";

let productos = [];

// =====================================================
// ELEMENTOS DEL HTML
// =====================================================

const contenedorProductos =
    document.getElementById("contenedorProductos");

const estadoCarga =
    document.getElementById("estadoCarga");

const estadoVacio =
    document.getElementById("estadoVacio");

const mensajeError =
    document.getElementById("mensajeError");

const buscarProducto =
    document.getElementById("buscarProducto");

const filtroEstado =
    document.getElementById("filtroEstado");

const botonActualizar =
    document.getElementById("botonActualizar");

const totalProductos =
    document.getElementById("totalProductos");

const totalDisponibles =
    document.getElementById("totalDisponibles");

const totalEnSubasta =
    document.getElementById("totalEnSubasta");

const totalVendidos =
    document.getElementById("totalVendidos");

// =====================================================
// INICIO
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    registrarEventos();
    cargarProductos();
});

// =====================================================
// EVENTOS
// =====================================================

function registrarEventos() {

    buscarProducto.addEventListener(
        "input",
        mostrarProductosFiltrados
    );

    filtroEstado.addEventListener(
        "change",
        mostrarProductosFiltrados
    );

    botonActualizar.addEventListener(
        "click",
        cargarProductos
    );

    contenedorProductos.addEventListener(
        "click",
        manejarAccionProducto
    );
}

// =====================================================
// AUTENTICACIÓN
// =====================================================

function obtenerDatosSesion() {

    const token =
        localStorage.getItem("token");

    const usuarioId =
        localStorage.getItem("usuarioId");

    return {
        token,
        usuarioId
    };
}

function validarSesion() {

    const { token, usuarioId } =
        obtenerDatosSesion();

    if (!token || !usuarioId) {

        mostrarError(
            "No se encontró una sesión válida. " +
            "Inicia sesión nuevamente."
        );

        setTimeout(() => {
            window.location.href = "/login.html";
        }, 1500);

        return null;
    }

    return {
        token,
        usuarioId
    };
}

// =====================================================
// CONSULTAR PRODUCTOS
// =====================================================

async function cargarProductos() {

    ocultarError();
    mostrarCarga();

    const sesion = validarSesion();

    if (!sesion) {
        ocultarCarga();
        return;
    }

    try {

        const respuesta = await fetch(
            `${API_PRODUCTOS}/mis-productos`,
            {
                method: "GET",

                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${sesion.token}`,
                    "X-Usuario-Id": sesion.usuarioId
                }
            }
        );

        if (respuesta.status === 401 ||
            respuesta.status === 403) {

            localStorage.removeItem("token");
            localStorage.removeItem("usuarioId");

            throw new Error(
                "Tu sesión expiró o no tienes autorización."
            );
        }

        if (!respuesta.ok) {
            throw new Error(
                await obtenerMensajeError(respuesta)
            );
        }

        const datos =
            await respuesta.json();

        productos =
            Array.isArray(datos)
                ? datos
                : [];

        actualizarResumen();
        mostrarProductosFiltrados();

    } catch (error) {

        console.error(
            "Error al consultar productos:",
            error
        );

        productos = [];

        actualizarResumen();
        mostrarEstadoVacio(
            "No fue posible cargar los productos",
            error.message
        );

        mostrarError(
            error.message ||
            "Ocurrió un error al consultar los productos."
        );

    } finally {
        ocultarCarga();
    }
}

// =====================================================
// FILTRAR PRODUCTOS
// =====================================================

function mostrarProductosFiltrados() {

    const texto =
        buscarProducto.value
            .trim()
            .toLowerCase();

    const estado =
        filtroEstado.value;

    const productosFiltrados =
        productos.filter(producto => {

            const nombre =
                String(producto.nombre || "")
                    .toLowerCase();

            const descripcion =
                String(producto.descripcion || "")
                    .toLowerCase();

            const coincideTexto =
                nombre.includes(texto) ||
                descripcion.includes(texto);

            const coincideEstado =
                estado === "TODOS" ||
                producto.estado === estado;

            return coincideTexto &&
                   coincideEstado;
        });

    renderizarProductos(
        productosFiltrados
    );
}

// =====================================================
// MOSTRAR PRODUCTOS
// =====================================================

function renderizarProductos(lista) {

    contenedorProductos.innerHTML = "";

    if (lista.length === 0) {

        if (productos.length === 0) {

            mostrarEstadoVacio(
                "No tienes productos registrados",
                "Registra tu primer producto para comenzar a crear subastas."
            );

        } else {

            mostrarEstadoVacio(
                "No se encontraron productos",
                "Prueba con otra búsqueda o cambia el filtro."
            );
        }

        return;
    }

    estadoVacio.classList.add("oculto");
    contenedorProductos.classList.remove("oculto");

    lista.forEach(producto => {

        const tarjeta =
            crearTarjetaProducto(producto);

        contenedorProductos.appendChild(
            tarjeta
        );
    });
}

function crearTarjetaProducto(producto) {

    const tarjeta =
        document.createElement("article");

    tarjeta.className =
        "tarjeta-producto";

    tarjeta.dataset.productoId =
        producto.id;

    const imagen =
        producto.imagenUrl ||
        IMAGEN_PREDETERMINADA;

    const descripcion =
        producto.descripcion ||
        "Producto sin descripción.";

    tarjeta.innerHTML = `
        <div class="producto-imagen-contenedor">

            <img
                class="producto-imagen"
                src="${escaparHtml(imagen)}"
                alt="Imagen de ${escaparHtml(producto.nombre)}"
                loading="lazy"
            >

            <span class="
                estado-producto
                ${obtenerClaseEstado(producto.estado)}
            ">
                ${obtenerTextoEstado(producto.estado)}
            </span>

        </div>

        <div class="producto-contenido">

            <h2>
                ${escaparHtml(producto.nombre)}
            </h2>

            <p class="producto-descripcion">
                ${escaparHtml(descripcion)}
            </p>

            <div class="producto-informacion">

                <span>
                    Cantidad:
                    <strong>
                        ${producto.cantidadDisponible ?? 0}
                    </strong>
                </span>

                <span>
                    ${formatearFecha(producto.fechaRegistro)}
                </span>

            </div>

            <div class="producto-acciones">

                <button
                    type="button"
                    class="boton boton-secundario"
                    data-accion="ver"
                    data-producto-id="${producto.id}"
                >
                    Ver detalle
                </button>

                ${crearBotonesDisponibles(producto)}

            </div>

        </div>
    `;

    const imagenElemento =
        tarjeta.querySelector(".producto-imagen");

    imagenElemento.addEventListener(
        "error",
        () => {
            imagenElemento.src =
                IMAGEN_PREDETERMINADA;
        },
        { once: true }
    );

    return tarjeta;
}

function crearBotonesDisponibles(producto) {

    if (producto.estado !== "DISPONIBLE") {
        return "";
    }

    return `
        <button
            type="button"
            class="boton boton-secundario"
            data-accion="editar"
            data-producto-id="${producto.id}"
        >
            Editar
        </button>

        <button
            type="button"
            class="boton boton-principal boton-subastar"
            data-accion="subastar"
            data-producto-id="${producto.id}"
        >
            Publicar en subasta
        </button>

        <button
            type="button"
            class="boton boton-peligro boton-subastar"
            data-accion="eliminar"
            data-producto-id="${producto.id}"
        >
            Eliminar
        </button>
    `;
}

// =====================================================
// ACCIONES
// =====================================================

async function manejarAccionProducto(evento) {

    const boton =
        evento.target.closest(
            "[data-accion]"
        );

    if (!boton) {
        return;
    }

    const productoId =
        boton.dataset.productoId;

    const accion =
        boton.dataset.accion;

    switch (accion) {

        case "ver":

            window.location.href =
                `/productos/${productoId}`;

            break;

        case "editar":

            window.location.href =
                `/productos/${productoId}/editar`;

            break;

        case "subastar":

            window.location.href =
                `/subastas/crear?productoId=${productoId}`;

            break;

        case "eliminar":

            await eliminarProducto(
                productoId,
                boton
            );

            break;
    }
}

// =====================================================
// ELIMINAR PRODUCTO
// =====================================================

async function eliminarProducto(
    productoId,
    boton
) {

    const producto =
        productos.find(
            item =>
                String(item.id) ===
                String(productoId)
        );

    const nombreProducto =
        producto?.nombre ||
        "este producto";

    const confirmado =
        window.confirm(
            `¿Deseas eliminar "${nombreProducto}"?`
        );

    if (!confirmado) {
        return;
    }

    const sesion =
        validarSesion();

    if (!sesion) {
        return;
    }

    const textoOriginal =
        boton.textContent;

    boton.disabled = true;
    boton.textContent = "Eliminando...";

    try {

        const respuesta = await fetch(
            `${API_PRODUCTOS}/${productoId}`,
            {
                method: "DELETE",

                headers: {
                    "Authorization":
                        `Bearer ${sesion.token}`,

                    "X-Usuario-Id":
                        sesion.usuarioId
                }
            }
        );

        if (!respuesta.ok) {
            throw new Error(
                await obtenerMensajeError(respuesta)
            );
        }

        productos =
            productos.filter(
                item =>
                    String(item.id) !==
                    String(productoId)
            );

        actualizarResumen();
        mostrarProductosFiltrados();

    } catch (error) {

        console.error(
            "Error al eliminar producto:",
            error
        );

        mostrarError(
            error.message ||
            "No fue posible eliminar el producto."
        );

        boton.disabled = false;
        boton.textContent = textoOriginal;
    }
}

// =====================================================
// RESUMEN
// =====================================================

function actualizarResumen() {

    totalProductos.textContent =
        productos.length;

    totalDisponibles.textContent =
        contarEstado("DISPONIBLE");

    totalEnSubasta.textContent =
        contarEstado("SUBASTADO");

    totalVendidos.textContent =
        contarEstado("VENDIDO");
}

function contarEstado(estado) {

    return productos.filter(
        producto =>
            producto.estado === estado
    ).length;
}

// =====================================================
// ESTADOS VISUALES
// =====================================================

function mostrarCarga() {

    estadoCarga.classList.remove("oculto");
    estadoVacio.classList.add("oculto");
    contenedorProductos.classList.add("oculto");

    botonActualizar.disabled = true;
    botonActualizar.textContent =
        "Actualizando...";
}

function ocultarCarga() {

    estadoCarga.classList.add("oculto");

    botonActualizar.disabled = false;
    botonActualizar.textContent =
        "↻ Actualizar";
}

function mostrarEstadoVacio(
    titulo,
    descripcion
) {

    estadoVacio.querySelector("h2")
        .textContent = titulo;

    estadoVacio.querySelector("p")
        .textContent = descripcion;

    contenedorProductos.classList.add(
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
}

function ocultarError() {

    mensajeError.textContent = "";

    mensajeError.classList.add(
        "oculto"
    );
}

// =====================================================
// FUNCIONES AUXILIARES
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

function formatearFecha(fecha) {

    if (!fecha) {
        return "Sin fecha";
    }

    const fechaObjeto =
        new Date(fecha);

    if (Number.isNaN(
        fechaObjeto.getTime()
    )) {
        return "Fecha inválida";
    }

    return new Intl.DateTimeFormat(
        "es-MX",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    ).format(fechaObjeto);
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
               `Error HTTP ${respuesta.status}`;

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