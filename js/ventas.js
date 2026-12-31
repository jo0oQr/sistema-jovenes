// ===== Pantalla ventas: rifas activas y platos únicos (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    doc,
    getDocs,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { cargarRolUsuario, aplicarPermisosNavbar, leerCache, guardarCache } from "./roles.js";

const CLAVE_CACHE_VENTAS = "sj_cache_ventas";
const cacheVentas = leerCache(CLAVE_CACHE_VENTAS);

const tabRifas = document.getElementById("tab-rifas");
const tabPlatos = document.getElementById("tab-platos");
const listaRifas = document.getElementById("lista-rifas");
const listaPlatos = document.getElementById("lista-platos");
const listaRifasActivas = document.getElementById("lista-rifas-activas");
const subRifas = document.getElementById("sub-rifas");
const subPlatos = document.getElementById("sub-platos");

let rifasCache = Array.isArray(cacheVentas?.rifas) ? cacheVentas.rifas : [];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// convierte "2026-05-15" en "15 may 2026" o "15 may"
function fechaTexto(fechaIso, conAnio) {
    if (!fechaIso) return "";
    const partes = fechaIso.split("-");
    if (partes.length !== 3) return fechaIso;
    const mes = MESES_CORTOS[Number(partes[1]) - 1] || partes[1];
    return conAnio ? partes[2] + " " + mes + " " + partes[0] : partes[2] + " " + mes;
}

function tituloRifa(rifa) {
    if (rifa.premio && rifa.premio.trim()) {
        const premio = rifa.premio.trim();
        return /^rifa\b/i.test(premio) ? premio : "Rifa " + premio;
    }
    return "Rifa " + fechaCorta(rifa.fecha);
}

async function cargarVentas() {
    if (rifasCache.length === 0 && !cacheVentas) {
        listaRifasActivas.replaceChildren();
        const cargando = document.createElement("div");
        cargando.className = "cargando";
        cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando rifas...</span>';
        listaRifasActivas.appendChild(cargando);
    }

    try {
        const [snapRifas, snapPlatos] = await Promise.all([
            getDocs(collection(db, "rifas")),
            getDocs(collection(db, "platos"))
        ]);

        rifasCache = snapRifas.docs.map(d => ({ id: d.id, ...d.data() }));
        const totalPlatos = snapPlatos.size;
        if (subPlatos) {
            subPlatos.textContent = totalPlatos === 1 ? "1 activo" : totalPlatos + " activos";
        }
        guardarCache(CLAVE_CACHE_VENTAS, { rifas: rifasCache, totalPlatos: totalPlatos });
        dibujarRifasActivas();
    } catch (error) {
        console.error("Error al cargar ventas:", error);
        listaRifasActivas.replaceChildren();
        const err = document.createElement("p");
        err.className = "rifas-vacio";
        err.textContent = "No se pudieron cargar las rifas.";
        listaRifasActivas.appendChild(err);
    }
}

function dibujarRifasActivas() {
    listaRifasActivas.replaceChildren();
    const activas = rifasCache.filter(r => !estaRifaCerrada(r));

    subRifas.textContent = activas.length === 1 ? "1 activa" : activas.length + " activas";

    if (activas.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "rifas-vacio";
        vacio.textContent = "No hay rifas activas en este momento.";
        listaRifasActivas.appendChild(vacio);
        return;
    }

    activas.forEach(function (rifa) {
        const nombre = tituloRifa(rifa);
        const vendidos = Array.isArray(rifa.numeros) ? rifa.numeros.length : 0;
        const total = Number(rifa.cantidad) || 0;
        const porcentaje = total > 0 ? Math.min(100, Math.round((vendidos / total) * 100)) : 0;

        const tarjeta = document.createElement("article");
        tarjeta.className = "rifa-card";

        tarjeta.innerHTML =
            '<div class="rifa-card__superior">' +
                '<h3 class="rifa-card__titulo">' +
                    '<a class="rifa-card__enlace" href="numeros.html?id=' + rifa.id + '"></a>' +
                '</h3>' +
                '<span class="rifa-card__estado rifa-card__estado--activa">Activa</span>' +
            '</div>' +
            '<p class="rifa-card__sorteo"></p>' +
            '<div class="rifa-card__progreso-texto">' +
                '<span class="rifa-card__progreso-etiqueta">Números vendidos</span>' +
                '<span class="rifa-card__progreso-numeros">' + vendidos + ' / ' + total + '</span>' +
            '</div>' +
            '<div class="rifa-card__barra">' +
                '<div class="rifa-card__barra-relleno" style="width: ' + porcentaje + '%"></div>' +
            '</div>' +
            '<div class="rifa-card__pie">' +
                '<span class="rifa-card__venta"></span>' +
                '<div class="rifa-card__acciones">' +
                    '<svg class="rifa-card__flecha" viewBox="0 0 24 24" aria-hidden="true">' +
                        '<polyline points="9 18 15 12 9 6"></polyline>' +
                    '</svg>' +
                    '<div class="dropdown">' +
                        '<button type="button" class="rifa-card__menu" data-bs-toggle="dropdown" aria-label="Opciones">&#8942;</button>' +
                        '<ul class="dropdown-menu dropdown-menu-end">' +
                            '<li><button type="button" class="dropdown-item">Cerrar rifa</button></li>' +
                        '</ul>' +
                    '</div>' +
                '</div>' +
            '</div>';

        tarjeta.querySelector(".rifa-card__enlace").textContent = nombre;
        tarjeta.querySelector(".rifa-card__sorteo").textContent = "Sorteo " + fechaTexto(rifa.fecha, true);
        tarjeta.querySelector(".rifa-card__venta").textContent =
            "Venta: " + fechaTexto(rifa.ventaInicio, false) + " – " + fechaTexto(rifa.ventaFin, false);

        tarjeta.querySelector(".dropdown-item").addEventListener("click", async function () {
            await updateDoc(doc(db, "rifas", rifa.id), { cerrada: true });
            await cargarVentas();
        });

        listaRifasActivas.appendChild(tarjeta);
    });
}

function seleccionarTipo(tipo) {
    const esRifa = tipo === "rifas";

    tabRifas.classList.toggle("venta-card--activa", esRifa);
    tabPlatos.classList.toggle("venta-card--activa", !esRifa);

    listaRifas.classList.toggle("d-none", !esRifa);
    listaPlatos.classList.toggle("d-none", esRifa);
}

tabRifas.addEventListener("click", () => seleccionarTipo("rifas"));
tabPlatos.addEventListener("click", () => seleccionarTipo("platos"));

if (cacheVentas) {
    if (subPlatos && typeof cacheVentas.totalPlatos === "number") {
        subPlatos.textContent = cacheVentas.totalPlatos === 1 ? "1 activo" : cacheVentas.totalPlatos + " activos";
    }
    dibujarRifasActivas();
}

onAuthStateChanged(auth, async function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    const rol = await cargarRolUsuario(user);
    if (rol !== "admin" && rol !== "tesorera") {
        window.location.replace("./calendario.html");
        return;
    }
    aplicarPermisosNavbar(rol);
    cargarVentas();
});

setInterval(() => {
    if (rifasCache.length > 0) dibujarRifasActivas();
}, 30000);
