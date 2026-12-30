// ===== Detalle de plato único (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    doc,
    getDoc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const idPlato = new URLSearchParams(location.search).get("id");
const MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const modalEditar = new bootstrap.Modal(document.getElementById("modal-editar-plato"));
const listaPedidos = document.getElementById("lista-pedidos");
const btnRegistrarCompra = document.getElementById("btn-registrar-compra");

let plato = null;
let filtroActual = "por-entregar";

function formatoPrecio(valor) {
    return "$" + Number(valor || 0).toLocaleString("es-CL");
}

function rangoVentaTexto(inicio, fin) {
    if (!inicio || !fin) return "";
    const p1 = inicio.split("-");
    const p2 = fin.split("-");
    if (p1.length !== 3 || p2.length !== 3) return "";
    const d1 = Number(p1[2]);
    const d2 = Number(p2[2]);
    const m1 = MESES_LARGO[Number(p1[1]) - 1] || "";
    const m2 = MESES_LARGO[Number(p2[1]) - 1] || "";
    return m1 === m2
        ? `Venta del ${d1} al ${d2} de ${m2}`
        : `Venta del ${d1} de ${m1} al ${d2} de ${m2}`;
}

async function cargarPlato() {
    if (!idPlato) {
        location.href = "platos.html";
        return;
    }

    listaPedidos.replaceChildren();
    const cargando = document.createElement("div");
    cargando.className = "cargando";
    cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando pedidos...</span>';
    listaPedidos.appendChild(cargando);

    try {
        const snap = await getDoc(doc(db, "platos", idPlato));
        if (!snap.exists()) {
            location.href = "platos.html";
            return;
        }
        plato = { id: snap.id, ...snap.data() };
        if (!Array.isArray(plato.pedidos)) plato.pedidos = [];
        btnRegistrarCompra.href = "vender-plato.html?id=" + plato.id;
        dibujarPantalla();
    } catch (error) {
        console.error("Error al cargar plato:", error);
        location.href = "platos.html";
    }
}

function dibujarPantalla() {
    if (!plato) return;

    document.getElementById("titulo-plato").textContent = plato.nombre || "Platos únicos";
    document.getElementById("subtitulo-venta").textContent = rangoVentaTexto(plato.ventaInicio, plato.ventaFin);
    document.getElementById("valor-plato").textContent = formatoPrecio(plato.precio);
    document.getElementById("cupo-total").textContent = Number(plato.cantidad) || 0;

    const pedidos = plato.pedidos || [];
    let vendidos = 0;
    let entregados = 0;
    let efectivo = 0;
    let transferencia = 0;
    let pendienteMonto = 0;
    let pendientePlatos = 0;

    let cantPorEntregar = 0;
    let cantParcial = 0;
    let cantEntregados = 0;

    pedidos.forEach(p => {
        const cant = Number(p.cantidad) || 0;
        const entr = Math.min(cant, Number(p.entregados) || 0);
        const faltan = cant - entr;
        const monto = Number(p.monto) || (cant * (Number(plato.precio) || 0));

        vendidos += cant;
        entregados += entr;

        if (p.pago === "Efectivo") efectivo += monto;
        else if (p.pago === "Transferencia") transferencia += monto;
        else {
            pendienteMonto += monto;
            pendientePlatos += cant;
        }

        if (faltan > 0) cantPorEntregar += faltan;
        if (entr > 0 && faltan > 0) cantParcial += 1;
        if (entr > 0 && faltan === 0) cantEntregados += cant;
    });

    const porEntregar = Math.max(0, vendidos - entregados);
    const totalDinero = efectivo + transferencia + pendienteMonto;

    document.getElementById("total-vendidos").textContent = vendidos;
    document.getElementById("total-entregados").textContent = entregados;
    document.getElementById("total-por-entregar").textContent = porEntregar;

    document.getElementById("dinero-recaudado").textContent = "Dinero recaudado · " + formatoPrecio(totalDinero);
    document.getElementById("monto-efectivo").textContent = formatoPrecio(efectivo);
    document.getElementById("monto-transferencia").textContent = formatoPrecio(transferencia);
    document.getElementById("etiqueta-pendiente").textContent =
        `Pendiente (${pendientePlatos} ${pendientePlatos === 1 ? "plato" : "platos"})`;
    document.getElementById("monto-pendiente").textContent = formatoPrecio(pendienteMonto);

    document.getElementById("filtro-por-entregar").textContent = `Por entregar (${cantPorEntregar})`;
    document.getElementById("filtro-parcial").textContent = `Parcial (${cantParcial})`;
    document.getElementById("filtro-entregados").textContent = `Entregados (${cantEntregados})`;

    dibujarPedidos(pedidos);
}

function dibujarPedidos(pedidos) {
    listaPedidos.replaceChildren();

    const filtrados = pedidos.filter(p => {
        const cant = Number(p.cantidad) || 0;
        const entr = Math.min(cant, Number(p.entregados) || 0);
        const faltan = cant - entr;

        if (filtroActual === "por-entregar") return faltan > 0;
        if (filtroActual === "parcial") return entr > 0 && faltan > 0;
        if (filtroActual === "entregados") return faltan === 0;
        return true;
    });

    if (filtrados.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "rifas-vacio";
        vacio.textContent = "No hay pedidos en esta categoría.";
        listaPedidos.appendChild(vacio);
        return;
    }

    filtrados.forEach(pedido => {
        const cant = Number(pedido.cantidad) || 0;
        const entr = Math.min(cant, Number(pedido.entregados) || 0);
        const faltan = cant - entr;

        const card = document.createElement("article");
        card.className = "pedido-card";

        const top = document.createElement("div");
        top.className = "pedido-card__top";

        const info = document.createElement("div");
        const nombre = document.createElement("div");
        nombre.className = "pedido-card__nombre";
        nombre.textContent = pedido.comprador || "Sin nombre";

        const detalle = document.createElement("div");
        detalle.className = "pedido-card__detalle";
        detalle.textContent = `${cant} ${cant === 1 ? "plato" : "platos"} · Entregados ${entr}/${cant} · ${pedido.pago}`;

        info.append(nombre, detalle);

        const monto = document.createElement("span");
        monto.className = "pedido-card__monto";
        monto.textContent = formatoPrecio(pedido.monto);

        top.append(info, monto);
        card.appendChild(top);

        if (faltan > 0 || pedido.pago === "Pendiente") {
            const acciones = document.createElement("div");
            acciones.className = "pedido-card__acciones";

            if (faltan > 0) {
                if (faltan > 1) {
                    const btnUno = document.createElement("button");
                    btnUno.type = "button";
                    btnUno.className = "pedido-btn";
                    btnUno.textContent = "+1 entregado";
                    btnUno.addEventListener("click", () => actualizarPedido(pedido.id, { entregados: entr + 1 }));
                    acciones.appendChild(btnUno);
                }

                const btnTodo = document.createElement("button");
                btnTodo.type = "button";
                btnTodo.className = "pedido-btn pedido-btn--principal";
                btnTodo.textContent = faltan === 1 ? "Marcar entregado" : "Entregar todos";
                btnTodo.addEventListener("click", () => actualizarPedido(pedido.id, { entregados: cant }));
                acciones.appendChild(btnTodo);
            }

            if (pedido.pago === "Pendiente") {
                const btnPagar = document.createElement("button");
                btnPagar.type = "button";
                btnPagar.className = "pedido-btn";
                btnPagar.textContent = "Pagado (Efectivo)";
                btnPagar.addEventListener("click", () => actualizarPedido(pedido.id, { pago: "Efectivo" }));
                acciones.appendChild(btnPagar);

                const btnTransf = document.createElement("button");
                btnTransf.type = "button";
                btnTransf.className = "pedido-btn";
                btnTransf.textContent = "Pagado (Transf.)";
                btnTransf.addEventListener("click", () => actualizarPedido(pedido.id, { pago: "Transferencia" }));
                acciones.appendChild(btnTransf);
            }

            card.appendChild(acciones);
        }

        listaPedidos.appendChild(card);
    });
}

async function actualizarPedido(pedidoId, cambios) {
    const pedidosActualizados = (plato.pedidos || []).map(p =>
        p.id === pedidoId ? { ...p, ...cambios } : p
    );

    try {
        await updateDoc(doc(db, "platos", plato.id), { pedidos: pedidosActualizados });
        plato.pedidos = pedidosActualizados;
        dibujarPantalla();
    } catch (error) {
        console.error("Error al actualizar pedido:", error);
        alert("No se pudo actualizar el pedido.");
    }
}

document.getElementById("filtros-pedidos").addEventListener("click", function (e) {
    const btn = e.target.closest("[data-filtro]");
    if (!btn) return;
    filtroActual = btn.dataset.filtro;
    document.querySelectorAll(".plato-filtro").forEach(b =>
        b.classList.toggle("plato-filtro--activo", b === btn)
    );
    dibujarPedidos(plato ? plato.pedidos : []);
});

document.getElementById("btn-editar-plato").addEventListener("click", function () {
    if (!plato) return;
    document.getElementById("edit-precio").value = plato.precio || 0;
    document.getElementById("edit-cantidad").value = plato.cantidad || 1;
    modalEditar.show();
});

document.getElementById("form-editar-plato").addEventListener("submit", async function (e) {
    e.preventDefault();
    const nuevoPrecio = Number(document.getElementById("edit-precio").value);
    const nuevaCantidad = Number(document.getElementById("edit-cantidad").value);

    try {
        await updateDoc(doc(db, "platos", plato.id), {
            precio: nuevoPrecio,
            cantidad: nuevaCantidad
        });
        plato.precio = nuevoPrecio;
        plato.cantidad = nuevaCantidad;
        modalEditar.hide();
        dibujarPantalla();
    } catch (error) {
        console.error("Error al editar plato:", error);
        alert("No se pudo actualizar el plato.");
    }
});

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarPlato();
});
