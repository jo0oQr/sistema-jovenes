// ===== Lista de platos únicos (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    getDocs,
    doc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const listaPlatos = document.getElementById("lista-platos");
const conteoPlatos = document.getElementById("conteo-platos");
const ventanaBorrar = new bootstrap.Modal(document.getElementById("ventana-borrar"));
let platoPorBorrar = null;

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// convierte "2026-05-15" en "15 may 2026" o "15 may"
function fechaTexto(fechaIso, conAnio) {
    if (!fechaIso) return "";
    const partes = fechaIso.split("-");
    if (partes.length !== 3) return fechaIso;
    const mes = MESES_CORTOS[Number(partes[1]) - 1] || partes[1];
    return conAnio ? partes[2] + " " + mes + " " + partes[0] : partes[2] + " " + mes;
}

function formatoPrecio(valor) {
    return "$" + Number(valor || 0).toLocaleString("es-CL");
}

async function cargarPlatos() {
    listaPlatos.replaceChildren();
    const cargando = document.createElement("div");
    cargando.className = "cargando";
    cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando platos únicos...</span>';
    listaPlatos.appendChild(cargando);

    try {
        const snapshot = await getDocs(collection(db, "platos"));
        const platos = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        platos.sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
        dibujarPlatos(platos);
    } catch (error) {
        console.error("Error al cargar platos únicos:", error);
        listaPlatos.replaceChildren();
        const err = document.createElement("p");
        err.className = "rifas-vacio";
        err.textContent = "No se pudieron cargar los platos únicos.";
        listaPlatos.appendChild(err);
    }
}

function dibujarPlatos(platos) {
    listaPlatos.replaceChildren();

    conteoPlatos.textContent = platos.length === 0
        ? ""
        : platos.length === 1 ? "1 plato" : platos.length + " platos";

    if (platos.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "rifas-vacio";
        vacio.textContent = "Todavía no hay platos únicos registrados.";
        listaPlatos.appendChild(vacio);
        return;
    }

    platos.forEach(function (plato) {
        const nombre = plato.nombre || "Plato único";
        const vendidos = Number(plato.vendidos) || 0;
        const total = Number(plato.cantidad) || 0;
        const porcentaje = total > 0 ? Math.min(100, Math.round((vendidos / total) * 100)) : 0;
        const cerrado = Boolean(plato.cerrado || plato.cerrada);

        const tarjeta = document.createElement("article");
        tarjeta.className = cerrado ? "rifa-card rifa-card--cerrada" : "rifa-card";

        const opcionEstado = cerrado
            ? ""
            : '<li><button type="button" class="dropdown-item" data-accion="cerrar">Cerrar plato único</button></li>';

        tarjeta.innerHTML =
            '<div class="rifa-card__superior">' +
                '<h3 class="rifa-card__titulo">' +
                    '<a class="rifa-card__enlace" href="detalle-plato.html?id=' + plato.id + '"></a>' +
                '</h3>' +
                '<span class="rifa-card__estado"></span>' +
            '</div>' +
            '<p class="rifa-card__sorteo"></p>' +
            '<div class="rifa-card__progreso-texto">' +
                '<span class="rifa-card__progreso-etiqueta">Platos vendidos</span>' +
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
                            opcionEstado +
                            '<li><button type="button" class="dropdown-item" data-accion="borrar">Borrar</button></li>' +
                        '</ul>' +
                    '</div>' +
                '</div>' +
            '</div>';

        tarjeta.querySelector(".rifa-card__enlace").textContent = nombre;
        tarjeta.querySelector(".rifa-card__estado").textContent = cerrado
            ? "Cerrado · " + formatoPrecio(plato.precio)
            : formatoPrecio(plato.precio);
        tarjeta.querySelector(".rifa-card__sorteo").textContent = "Fecha del plato: " + fechaTexto(plato.fecha, true);
        tarjeta.querySelector(".rifa-card__venta").textContent =
            "Venta: " + fechaTexto(plato.ventaInicio, false) + " – " + fechaTexto(plato.ventaFin, false);

        const btnCerrar = tarjeta.querySelector('[data-accion="cerrar"]');
        if (btnCerrar) {
            btnCerrar.addEventListener("click", async function () {
                await updateDoc(doc(db, "platos", plato.id), { cerrado: true });
                await cargarPlatos();
            });
        }

        tarjeta.querySelector('[data-accion="borrar"]').addEventListener("click", function () {
            platoPorBorrar = plato;
            document.getElementById("texto-borrar").textContent =
                "¿Deseas borrar el plato «" + nombre + "»?";
            ventanaBorrar.show();
        });

        listaPlatos.appendChild(tarjeta);
    });
}

document.getElementById("btn-borrar").addEventListener("click", async function () {
    if (!platoPorBorrar) return;
    try {
        await deleteDoc(doc(db, "platos", platoPorBorrar.id));
        platoPorBorrar = null;
        ventanaBorrar.hide();
        await cargarPlatos();
    } catch (error) {
        console.error("Error al borrar plato único:", error);
        alert("No se pudo borrar el plato único.");
    }
});

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarPlatos();
});
