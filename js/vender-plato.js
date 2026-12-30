// ===== Vender plato único (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    doc,
    getDoc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const idPlato = new URLSearchParams(location.search).get("id");
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const btnVolver = document.getElementById("btn-volver");
const cantidadValor = document.getElementById("cantidad-valor");
const totalPagar = document.getElementById("total-pagar");
const formVenta = document.getElementById("form-venta-plato");
const btnRegistrar = document.getElementById("btn-registrar");

let plato = null;
let cantidad = 1;
let medioPago = "Efectivo";
let cuposDisponibles = 0;

function formatoPrecio(valor) {
    return "$" + Number(valor || 0).toLocaleString("es-CL");
}

function fechaCortaTexto(fechaIso) {
    if (!fechaIso) return "";
    const partes = fechaIso.split("-");
    if (partes.length !== 3) return fechaIso;
    const mes = MESES_CORTOS[Number(partes[1]) - 1] || partes[1];
    return Number(partes[2]) + " " + mes;
}

function actualizarTotal() {
    cantidadValor.textContent = cantidad;
    const precio = Number(plato ? plato.precio : 0) || 0;
    totalPagar.textContent = formatoPrecio(cantidad * precio);
}

async function cargarPlato() {
    if (!idPlato) {
        location.href = "platos.html";
        return;
    }

    btnVolver.href = "detalle-plato.html?id=" + idPlato;

    try {
        const snap = await getDoc(doc(db, "platos", idPlato));
        if (!snap.exists()) {
            location.href = "platos.html";
            return;
        }

        plato = { id: snap.id, ...snap.data() };
        const pedidos = Array.isArray(plato.pedidos) ? plato.pedidos : [];
        const vendidos = pedidos.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);
        cuposDisponibles = Math.max(0, (Number(plato.cantidad) || 0) - vendidos);

        document.getElementById("plato-nombre").textContent = plato.nombre || "Plato único";
        document.getElementById("plato-info").textContent =
            `Entrega ${fechaCortaTexto(plato.fecha)} · ${cuposDisponibles} cupos disponibles`;
        document.getElementById("plato-precio").textContent = formatoPrecio(plato.precio);

        if (cuposDisponibles === 0) {
            btnRegistrar.disabled = true;
            btnRegistrar.textContent = "Sin cupos disponibles";
        }

        actualizarTotal();
    } catch (error) {
        console.error("Error al cargar plato:", error);
        location.href = "platos.html";
    }
}

document.getElementById("btn-restar").addEventListener("click", function () {
    if (cantidad > 1) {
        cantidad--;
        actualizarTotal();
    }
});

document.getElementById("btn-sumar").addEventListener("click", function () {
    if (cuposDisponibles === 0 || cantidad < cuposDisponibles) {
        cantidad++;
        actualizarTotal();
    }
});

document.getElementById("pago-opciones").addEventListener("click", function (e) {
    const btn = e.target.closest("[data-pago]");
    if (!btn) return;
    medioPago = btn.dataset.pago;
    document.querySelectorAll(".pago-opcion").forEach(b =>
        b.classList.toggle("pago-opcion--activo", b === btn)
    );
});

formVenta.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!plato) return;

    const comprador = document.getElementById("comprador").value.trim();
    if (!comprador) return;

    if (cantidad > cuposDisponibles) {
        alert("Solo quedan " + cuposDisponibles + " cupos disponibles.");
        return;
    }

    btnRegistrar.disabled = true;

    const pedidos = Array.isArray(plato.pedidos) ? [...plato.pedidos] : [];
    const precio = Number(plato.precio) || 0;

    pedidos.push({
        id: String(Date.now()),
        comprador: comprador,
        cantidad: cantidad,
        entregados: 0,
        pago: medioPago,
        monto: cantidad * precio
    });

    const totalVendidos = pedidos.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);

    try {
        await updateDoc(doc(db, "platos", plato.id), {
            pedidos: pedidos,
            vendidos: totalVendidos
        });
        location.href = "detalle-plato.html?id=" + plato.id;
    } catch (error) {
        console.error("Error al registrar venta:", error);
        alert("No se pudo registrar la venta.");
        btnRegistrar.disabled = false;
    }
});

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarPlato();
});
