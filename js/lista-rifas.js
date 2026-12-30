// ===== Lista de rifas cerradas (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    doc,
    getDocs,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const listaRifas = document.getElementById("lista-rifas");
const conteoRifas = document.getElementById("conteo-rifas");
const ventanaBorrar = new bootstrap.Modal(document.getElementById("ventana-borrar"));
let rifaPorBorrar = null;
let rifasCache = [];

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

async function cargarRifas() {
    listaRifas.replaceChildren();
    const cargando = document.createElement("div");
    cargando.className = "cargando";
    cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando rifas...</span>';
    listaRifas.appendChild(cargando);

    try {
        const snapshot = await getDocs(collection(db, "rifas"));
        rifasCache = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        dibujarRifas();
    } catch (error) {
        console.error("Error al cargar rifas:", error);
        listaRifas.replaceChildren();
        const err = document.createElement("p");
        err.className = "rifas-vacio";
        err.textContent = "No se pudieron cargar las rifas.";
        listaRifas.appendChild(err);
    }
}

function dibujarRifas() {
    listaRifas.replaceChildren();
    const cerradas = rifasCache.filter(estaRifaCerrada);

    conteoRifas.textContent = cerradas.length === 0
        ? ""
        : cerradas.length === 1 ? "1 rifa" : cerradas.length + " rifas";

    if (cerradas.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "rifas-vacio";
        vacio.textContent = "Todavía no hay rifas cerradas.";
        listaRifas.appendChild(vacio);
        return;
    }

    cerradas.forEach(function (rifa) {
        const nombre = tituloRifa(rifa);
        const vendidos = Array.isArray(rifa.numeros) ? rifa.numeros.length : 0;
        const total = Number(rifa.cantidad) || 0;
        const porcentaje = total > 0 ? Math.min(100, Math.round((vendidos / total) * 100)) : 0;
        const vencida = estaRifaVencida(rifa);
        const tarjeta = document.createElement("article");
        tarjeta.className = "rifa-card rifa-card--cerrada";

        const opcionReabrir = !vencida && rifa.cerrada
            ? '<li><button type="button" class="dropdown-item" data-accion="reabrir">Reabrir</button></li>'
            : "";

        tarjeta.innerHTML =
            '<div class="rifa-card__superior">' +
                '<h3 class="rifa-card__titulo">' +
                    '<a class="rifa-card__enlace" href="numeros.html?id=' + rifa.id + '"></a>' +
                '</h3>' +
                '<span class="rifa-card__estado rifa-card__estado--cerrada">Cerrada</span>' +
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
                            opcionReabrir +
                            '<li><button type="button" class="dropdown-item" data-accion="borrar">Borrar</button></li>' +
                        '</ul>' +
                    '</div>' +
                '</div>' +
            '</div>';

        tarjeta.querySelector(".rifa-card__enlace").textContent = nombre;
        tarjeta.querySelector(".rifa-card__sorteo").textContent = "Sorteo " + fechaTexto(rifa.fecha, true);
        tarjeta.querySelector(".rifa-card__venta").textContent =
            "Venta: " + fechaTexto(rifa.ventaInicio, false) + " – " + fechaTexto(rifa.ventaFin, false);

        const btnReabrir = tarjeta.querySelector('[data-accion="reabrir"]');
        if (btnReabrir) {
            btnReabrir.addEventListener("click", async function () {
                await updateDoc(doc(db, "rifas", rifa.id), { cerrada: false });
                await cargarRifas();
            });
        }

        tarjeta.querySelector('[data-accion="borrar"]').addEventListener("click", function () {
            rifaPorBorrar = rifa.id;
            document.getElementById("texto-borrar").textContent =
                "¿Deseas borrar la " + nombre + "? Tiene " + vendidos +
                " números anotados y no se podrán recuperar.";
            ventanaBorrar.show();
        });

        listaRifas.appendChild(tarjeta);
    });
}

document.getElementById("btn-borrar").addEventListener("click", async function () {
    if (!rifaPorBorrar) return;
    try {
        await deleteDoc(doc(db, "rifas", rifaPorBorrar));
        rifaPorBorrar = null;
        ventanaBorrar.hide();
        await cargarRifas();
    } catch (error) {
        console.error("Error al borrar rifa:", error);
        alert("No se pudo borrar la rifa.");
    }
});

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarRifas();
});

setInterval(() => {
    if (rifasCache.length > 0) dibujarRifas();
}, 30000);
