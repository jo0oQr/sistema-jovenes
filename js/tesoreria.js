// ===== Tesorería: cálculo automático desde rifas, platos únicos y otros eventos (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const totalGeneralEl = document.getElementById("total-general");
const totalEfectivoEl = document.getElementById("total-efectivo");
const totalTransferenciaEl = document.getElementById("total-transferencia");
const totalPendienteEl = document.getElementById("total-pendiente");
const listaConceptosEl = document.getElementById("lista-conceptos");
const listaRifasCerradasEl = document.getElementById("lista-rifas-cerradas");
const listaPendientesEl = document.getElementById("lista-pendientes-tesoreria");
const btnEditarTotal = document.getElementById("btn-editar-total");
const formTotalGeneral = document.getElementById("form-total-general");
const inputTotalGeneral = document.getElementById("input-total-general");
const btnAutoTotal = document.getElementById("btn-auto-total");
const btnCancelarTotal = document.getElementById("btn-cancelar-total");

const CLAVE_TOTAL_MANUAL = "sj_total_general_manual";
let totalAutomaticoActual = 0;
let rifasCache = [];
let platosCache = [];

function formatoPesos(monto) {
    return "$" + Math.round(monto).toLocaleString("es-CL");
}

// Anima un monto desde 0 hasta su valor final con curva suave
function animarMonto(elemento, destino, duracion = 1600) {
    const valorFinal = Math.max(0, Number(destino) || 0);
    if (elemento._animacionId) {
        cancelAnimationFrame(elemento._animacionId);
        elemento._animacionId = null;
    }

    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (valorFinal === 0 || reducirMovimiento) {
        elemento.textContent = formatoPesos(valorFinal);
        return;
    }

    const inicio = performance.now();
    function paso(ahora) {
        const progreso = Math.min(1, (ahora - inicio) / duracion);
        const suavizado = 1 - Math.pow(1 - progreso, 3);
        elemento.textContent = formatoPesos(valorFinal * suavizado);

        if (progreso < 1) {
            elemento._animacionId = requestAnimationFrame(paso);
        } else {
            elemento.textContent = formatoPesos(valorFinal);
            elemento._animacionId = null;
        }
    }

    elemento.textContent = formatoPesos(0);
    elemento._animacionId = requestAnimationFrame(paso);
}

function leerListaLocal(clave) {
    try {
        return JSON.parse(localStorage.getItem(clave)) || [];
    } catch (e) {
        return [];
    }
}

function tituloRifa(rifa) {
    if (rifa.premio && rifa.premio.trim()) {
        const premio = rifa.premio.trim();
        return /^rifa\b/i.test(premio) ? premio : "Rifa " + premio;
    }
    return "Rifa " + fechaCorta(rifa.fecha);
}

function resumenRifa(rifa) {
    const precio = Number(rifa.precio) || 0;
    const numeros = Array.isArray(rifa.numeros) ? rifa.numeros : [];
    const totales = { efectivo: 0, transferencia: 0, pendiente: 0 };

    numeros.forEach(function (venta) {
        if (venta.pago === "Efectivo") totales.efectivo += precio;
        else if (venta.pago === "Transferencia") totales.transferencia += precio;
        else if (venta.pago === "Pendiente") totales.pendiente += precio;
    });

    return totales;
}

// suma efectivo, transferencia y pendiente solo de rifas cerradas
function calcularRifasCerradas() {
    const totales = { efectivo: 0, transferencia: 0, pendiente: 0 };

    rifasCache
        .filter(estaRifaCerrada)
        .forEach(function (rifa) {
            const r = resumenRifa(rifa);
            totales.efectivo += r.efectivo;
            totales.transferencia += r.transferencia;
            totales.pendiente += r.pendiente;
        });

    return totales;
}

// suma efectivo, transferencia y pendiente solo de platos únicos cerrados
function calcularPlatosCerrados() {
    const totales = { efectivo: 0, transferencia: 0, pendiente: 0 };
    const hoy = new Date().toISOString().slice(0, 10);

    platosCache
        .filter(function (plato) {
            if (plato.cerrado || plato.cerrada) return true;
            const fechaLimite = plato.ventaFin || plato.fecha;
            return Boolean(fechaLimite && hoy > fechaLimite);
        })
        .forEach(function (plato) {
            const precio = Number(plato.precio) || 0;
            const pedidos = Array.isArray(plato.pedidos) ? plato.pedidos : [];

            pedidos.forEach(function (pedido) {
                const monto = (Number(pedido.cantidad) || 1) * precio;
                if (pedido.pago === "Efectivo") totales.efectivo += monto;
                else if (pedido.pago === "Transferencia") totales.transferencia += monto;
                else if (pedido.pago === "Pendiente") totales.pendiente += monto;
            });
        });

    return totales;
}

// suma otros eventos registrados en tesorería
function calcularOtrosEventos() {
    const totales = { efectivo: 0, transferencia: 0, pendiente: 0 };

    leerListaLocal("sj_otros_ingresos").forEach(function (evento) {
        totales.efectivo += Number(evento.efectivo) || 0;
        totales.transferencia += Number(evento.transferencia) || 0;
        totales.pendiente += Number(evento.pendiente) || 0;
    });

    return totales;
}

function crearTarjetaConcepto(titulo, datos) {
    const total = datos.efectivo + datos.transferencia;
    const tarjeta = document.createElement("article");
    tarjeta.className = "concepto-card";

    tarjeta.innerHTML =
        '<div class="concepto-card__superior">' +
            '<h3 class="concepto-card__titulo"></h3>' +
            '<span class="concepto-card__total">' + formatoPesos(total) + '</span>' +
        '</div>' +
        '<div class="concepto-card__detalle">' +
            '<span>Efectivo: ' + formatoPesos(datos.efectivo) + '</span>' +
            '<span>Transf.: ' + formatoPesos(datos.transferencia) + '</span>' +
        '</div>';

    tarjeta.querySelector(".concepto-card__titulo").textContent = titulo;
    animarMonto(tarjeta.querySelector(".concepto-card__total"), total);
    return tarjeta;
}

function dibujarRifasCerradas() {
    listaRifasCerradasEl.replaceChildren();
    const cerradas = rifasCache.filter(estaRifaCerrada);

    if (cerradas.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "tesoreria-vacio";
        vacio.textContent = "Todavía no hay rifas cerradas.";
        listaRifasCerradasEl.appendChild(vacio);
        return;
    }

    cerradas.forEach(function (rifa) {
        const datos = resumenRifa(rifa);
        const total = datos.efectivo + datos.transferencia;

        const tarjeta = document.createElement("a");
        tarjeta.className = "concepto-card concepto-card--enlace";
        tarjeta.href = "numeros.html?id=" + rifa.id;

        const pendienteHtml = datos.pendiente > 0
            ? '<span>Pendiente: ' + formatoPesos(datos.pendiente) + '</span>'
            : "";

        tarjeta.innerHTML =
            '<div class="concepto-card__superior">' +
                '<h3 class="concepto-card__titulo"></h3>' +
                '<span class="concepto-card__total">' + formatoPesos(total) + '</span>' +
            '</div>' +
            '<div class="concepto-card__detalle">' +
                '<span>Efectivo: ' + formatoPesos(datos.efectivo) + '</span>' +
                '<span>Transf.: ' + formatoPesos(datos.transferencia) + '</span>' +
                pendienteHtml +
            '</div>';

        tarjeta.querySelector(".concepto-card__titulo").textContent = tituloRifa(rifa);
        listaRifasCerradasEl.appendChild(tarjeta);
    });
}

function dibujarPendientesTesoreria() {
    listaPendientesEl.replaceChildren();
    const rifasConPendientes = rifasCache
        .filter(estaRifaCerrada)
        .map(function (rifa) {
            const precio = Number(rifa.precio) || 0;
            const pendientes = (Array.isArray(rifa.numeros) ? rifa.numeros : [])
                .filter(v => v.pago === "Pendiente");
            return { rifa: rifa, precio: precio, pendientes: pendientes };
        })
        .filter(item => item.pendientes.length > 0);

    if (rifasConPendientes.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "tesoreria-vacio";
        vacio.textContent = "No hay pagos pendientes en actividades cerradas.";
        listaPendientesEl.appendChild(vacio);
        return;
    }

    rifasConPendientes.forEach(function (item) {
        const totalPendiente = item.pendientes.length * item.precio;

        // agrupa por comprador dentro de esta rifa
        const porComprador = new Map();
        item.pendientes.forEach(function (venta) {
            const nombre = (venta.comprador || "Sin nombre").trim();
            const clave = nombre.toLowerCase();
            if (!porComprador.has(clave)) {
                porComprador.set(clave, { nombre: nombre, numeros: [] });
            }
            porComprador.get(clave).numeros.push(venta.numero);
        });

        const tarjeta = document.createElement("a");
        tarjeta.className = "concepto-card concepto-card--enlace";
        tarjeta.href = "numeros.html?id=" + item.rifa.id;

        const superior = document.createElement("div");
        superior.className = "concepto-card__superior";

        const titulo = document.createElement("h3");
        titulo.className = "concepto-card__titulo";
        titulo.textContent = tituloRifa(item.rifa);

        const badge = document.createElement("span");
        badge.className = "concepto-card__estado-pendiente";
        badge.textContent = "Pendiente " + formatoPesos(totalPendiente);

        superior.append(titulo, badge);

        const detalleLista = document.createElement("div");
        detalleLista.className = "pendiente-detalle-lista";

        porComprador.forEach(function (persona) {
            persona.numeros.sort((a, b) => a - b);
            const monto = persona.numeros.length * item.precio;

            const fila = document.createElement("div");
            fila.className = "pendiente-detalle-fila";

            const izq = document.createElement("span");
            const nombreEl = document.createElement("span");
            nombreEl.className = "pendiente-detalle-fila__persona";
            nombreEl.textContent = persona.nombre + " ";

            const numsEl = document.createElement("span");
            numsEl.className = "pendiente-detalle-fila__numeros";
            numsEl.textContent = "(N° " + persona.numeros.join(", ") + ")";

            izq.append(nombreEl, numsEl);

            const montoEl = document.createElement("span");
            montoEl.className = "pendiente-detalle-fila__monto";
            montoEl.textContent = formatoPesos(monto);

            fila.append(izq, montoEl);
            detalleLista.appendChild(fila);
        });

        tarjeta.append(superior, detalleLista);
        listaPendientesEl.appendChild(tarjeta);
    });
}

function dibujarTesoreria() {
    const rifas = calcularRifasCerradas();
    const platos = calcularPlatosCerrados();
    const otros = calcularOtrosEventos();

    const efectivo = rifas.efectivo + platos.efectivo + otros.efectivo;
    const transferencia = rifas.transferencia + platos.transferencia + otros.transferencia;
    const pendiente = rifas.pendiente + platos.pendiente + otros.pendiente;
    totalAutomaticoActual = efectivo + transferencia;

    const totalManual = localStorage.getItem(CLAVE_TOTAL_MANUAL);
    const totalMostrado = totalManual !== null ? Number(totalManual) : totalAutomaticoActual;

    animarMonto(totalGeneralEl, totalMostrado);
    animarMonto(totalEfectivoEl, efectivo);
    animarMonto(totalTransferenciaEl, transferencia);
    animarMonto(totalPendienteEl, pendiente);

    listaConceptosEl.replaceChildren(
        crearTarjetaConcepto("Rifas", rifas),
        crearTarjetaConcepto("Platos únicos", platos),
        crearTarjetaConcepto("Otros eventos", otros)
    );

    dibujarRifasCerradas();
    dibujarPendientesTesoreria();
}

function mostrarEdicionTotal(activo) {
    totalGeneralEl.classList.toggle("d-none", activo);
    btnEditarTotal.classList.toggle("d-none", activo);
    formTotalGeneral.classList.toggle("d-none", !activo);
}

btnEditarTotal.addEventListener("click", function () {
    const totalManual = localStorage.getItem(CLAVE_TOTAL_MANUAL);
    inputTotalGeneral.value = totalManual !== null ? Number(totalManual) : totalAutomaticoActual;
    btnAutoTotal.classList.toggle("d-none", totalManual === null);
    mostrarEdicionTotal(true);
    inputTotalGeneral.focus();
});

btnCancelarTotal.addEventListener("click", function () {
    mostrarEdicionTotal(false);
});

btnAutoTotal.addEventListener("click", function () {
    localStorage.removeItem(CLAVE_TOTAL_MANUAL);
    mostrarEdicionTotal(false);
    async function cargarTesoreria() {
    try {
        const [snapRifas, snapPlatos] = await Promise.all([
            getDocs(collection(db, "rifas")),
            getDocs(collection(db, "platos"))
        ]);
        rifasCache = snapRifas.docs.map(d => ({ id: d.id, ...d.data() }));
        platosCache = snapPlatos.docs.map(d => ({ id: d.id, ...d.data() }));
        dibujarTesoreria();
    } catch (error) {
        console.error("Error al cargar tesorería:", error);
    }
}

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarTesoreria();
});
});

formTotalGeneral.addEventListener("submit", function (e) {
    e.preventDefault();
    const valor = Math.max(0, Number(inputTotalGeneral.value) || 0);
    localStorage.setItem(CLAVE_TOTAL_MANUAL, String(valor));
    mostrarEdicionTotal(false);
    async function cargarTesoreria() {
    try {
        const [snapRifas, snapPlatos] = await Promise.all([
            getDocs(collection(db, "rifas")),
            getDocs(collection(db, "platos"))
        ]);
        rifasCache = snapRifas.docs.map(d => ({ id: d.id, ...d.data() }));
        platosCache = snapPlatos.docs.map(d => ({ id: d.id, ...d.data() }));
        dibujarTesoreria();
    } catch (error) {
        console.error("Error al cargar tesorería:", error);
    }
}

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarTesoreria();
});
});

async function cargarTesoreria() {
    try {
        const [snapRifas, snapPlatos] = await Promise.all([
            getDocs(collection(db, "rifas")),
            getDocs(collection(db, "platos"))
        ]);
        rifasCache = snapRifas.docs.map(d => ({ id: d.id, ...d.data() }));
        platosCache = snapPlatos.docs.map(d => ({ id: d.id, ...d.data() }));
        dibujarTesoreria();
    } catch (error) {
        console.error("Error al cargar tesorería:", error);
    }
}

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarTesoreria();
});
