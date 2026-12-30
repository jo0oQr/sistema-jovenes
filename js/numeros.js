// ===== Números de la rifa (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    doc,
    getDoc,
    getDocs,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { cargarRolUsuario, aplicarPermisosNavbar } from "./roles.js";

const id = new URLSearchParams(location.search).get("id");
const cuadricula = document.getElementById("cuadricula");
const campo = idCampo => document.getElementById(idCampo);
const ventana = new bootstrap.Modal(campo("ventana-venta"));

let rifa = null;
let jovenes = [];
let numeroElegido = null;
let rolActual = "joven";
let uidActual = null;

async function cargarRifa() {
    if (!id) {
        location.href = "ventas.html";
        return;
    }

    cuadricula.replaceChildren();
    const cargando = document.createElement("div");
    cargando.className = "cargando col-12";
    cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando números...</span>';
    cuadricula.appendChild(cargando);

    try {
        const [snapRifa, snapUsuarios] = await Promise.all([
            getDoc(doc(db, "rifas", id)),
            getDocs(collection(db, "usuarios"))
        ]);

        if (!snapRifa.exists()) {
            location.href = "ventas.html";
            return;
        }

        rifa = { id: snapRifa.id, ...snapRifa.data() };
        if (!Array.isArray(rifa.numeros)) rifa.numeros = [];

        if (rolActual === "joven" && !(Array.isArray(rifa.encargados) && rifa.encargados.includes(uidActual))) {
            location.replace("calendario.html");
            return;
        }
        if (!Array.isArray(rifa.encargados)) rifa.encargados = [];

        jovenes = snapUsuarios.docs.map(d => ({
            id: d.id,
            nombre: d.data().nombre || "",
            apellido: d.data().apellido || ""
        }));
        jovenes.sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));

        iniciarPantalla();
    } catch (error) {
        console.error("Error al cargar rifa:", error);
        location.href = "ventas.html";
    }
}

function iniciarPantalla() {
    const titulo = rifa.premio && rifa.premio.trim()
        ? (/^rifa\b/i.test(rifa.premio.trim()) ? rifa.premio.trim() : "Rifa " + rifa.premio.trim())
        : "Rifa " + fechaCorta(rifa.fecha);
    campo("titulo-rifa").textContent = titulo;

    const encargadosIds = rifa.encargados.map(String);
    const encargadosLista = jovenes.filter(j => encargadosIds.includes(String(j.id)));

    const info = campo("info-rifa");
    info.style.whiteSpace = "pre-line";
    info.textContent = "Fecha: " + fechaCorta(rifa.fecha) +
        "\nPremio: " + rifa.premio +
        "\nValor por número: $" + Number(rifa.precio || 0).toLocaleString("es-CL") +
        "\nEncargados: " + (encargadosLista.map(nombreCompleto).join(", ") || "Sin encargados");

    document.querySelectorAll("[data-editar]").forEach(function (opcion) {
        opcion.href = "rifas.html?id=" + rifa.id + "&editar=" + opcion.dataset.editar;
    });

    cuadricula.replaceChildren();
    for (let n = 1; n <= rifa.cantidad; n++) {
        const columna = document.createElement("div");
        columna.className = "col";
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "btn btn-numero w-100";
        boton.textContent = n;
        columna.appendChild(boton);
        cuadricula.appendChild(columna);
    }

    const selectVendedor = campo("vendedor");
    selectVendedor.replaceChildren();
    encargadosLista.forEach(j => selectVendedor.add(new Option(nombreCompleto(j), j.id)));

    pintarNumeros();
    dibujarResumen();
    revisarCierre();
}

function pintarNumeros() {
    cuadricula.querySelectorAll("button").forEach(function (boton) {
        const venta = rifa.numeros.find(v => v.numero === Number(boton.textContent));
        boton.classList.toggle("vendido", Boolean(venta) && venta.pago !== "Pendiente");
        boton.classList.toggle("pendiente", Boolean(venta) && venta.pago === "Pendiente");
    });
}

async function guardarCambios() {
    try {
        await updateDoc(doc(db, "rifas", rifa.id), { numeros: rifa.numeros });
        pintarNumeros();
        dibujarResumen();
        revisarCierre();
        ventana.hide();
    } catch (error) {
        console.error("Error al guardar número:", error);
        alert("No se pudo guardar el cambio.");
    }
}

cuadricula.addEventListener("click", function (e) {
    if (!rifa) return;
    const boton = e.target.closest("button");
    if (!boton) return;

    numeroElegido = Number(boton.textContent);
    const venta = rifa.numeros.find(v => v.numero === numeroElegido);
    const cerrada = estaRifaCerrada(rifa);
    if (cerrada && !venta) return;

    campo("form-venta").reset();
    campo("titulo-numero").textContent = "Número " + numeroElegido;
    if (venta) {
        campo("comprador").value = venta.comprador;
        campo("pago").value = venta.pago;
        campo("vendedor").value = String(venta.vendedor || "");
    }

    const soloVer = cerrada && venta.pago !== "Pendiente";
    campo("comprador").disabled = cerrada;
    campo("vendedor").disabled = cerrada;
    campo("pago").disabled = soloVer;
    campo("btn-liberar").classList.toggle("d-none", cerrada);
    document.querySelector("#form-venta [type=submit]").classList.toggle("d-none", soloVer);
    ventana.show();
});

campo("form-venta").addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!rifa) return;
    const venta = rifa.numeros.find(v => v.numero === numeroElegido);

    if (estaRifaCerrada(rifa)) {
        if (venta && venta.pago === "Pendiente") venta.pago = campo("pago").value;
    } else {
        rifa.numeros = rifa.numeros.filter(v => v.numero !== numeroElegido);
        rifa.numeros.push({
            numero: numeroElegido,
            comprador: campo("comprador").value.trim(),
            pago: campo("pago").value,
            vendedor: campo("vendedor").value
        });
    }
    await guardarCambios();
});

campo("btn-liberar").addEventListener("click", async function () {
    if (!rifa || estaRifaCerrada(rifa)) return;
    if (!confirm("¿Borrar la venta de este número?")) return;
    rifa.numeros = rifa.numeros.filter(v => v.numero !== numeroElegido);
    await guardarCambios();
});

// ===== Resumen de plata =====
function dibujarResumen() {
    const contar = pago => rifa.numeros.filter(v => v.pago === pago).length;
    const fila = (texto, pago) =>
        "<div class='d-flex justify-content-between'><span>" + texto +
        " (" + contar(pago) + ")</span><strong>$" +
        (contar(pago) * rifa.precio).toLocaleString("es-CL") + "</strong></div>";

    const resumenEl = campo("resumen");
    resumenEl.classList.remove("d-none");
    resumenEl.innerHTML =
        fila("Efectivo", "Efectivo") +
        fila("Transferencia", "Transferencia") +
        fila("Por cobrar", "Pendiente");
}

// ===== Rifa cerrada: solo lectura y pagos pendientes =====
function revisarCierre() {
    if (!rifa) return;
    const cerrada = estaRifaCerrada(rifa);
    campo("pagos-pendientes").classList.toggle("d-none", !cerrada);
    document.querySelector(".encabezado .dropdown").classList.toggle("d-none", cerrada || rolActual !== "admin");
    if (!cerrada) return;

    campo("titulo-rifa").textContent = "Rifa " + fechaCorta(rifa.fecha) + " (cerrada)";

    const porComprador = new Map();
    rifa.numeros.filter(v => v.pago === "Pendiente").forEach(function (venta) {
        const nombre = (venta.comprador || "Sin nombre").trim();
        const clave = nombre.toLowerCase();
        if (!porComprador.has(clave)) porComprador.set(clave, { nombre: nombre, numeros: [] });
        porComprador.get(clave).numeros.push(venta.numero);
    });

    const lista = campo("lista-pendientes");
    lista.replaceChildren();
    if (porComprador.size === 0) {
        lista.textContent = "No hay pagos pendientes.";
        return;
    }

    porComprador.forEach(function (persona) {
        persona.numeros.sort((a, b) => a - b);
        const item = document.createElement("div");
        item.className = "pendiente-item";
        const info = document.createElement("div");
        info.className = "pendiente-item__info";

        const crear = (clase, texto) => {
            const el = document.createElement("span");
            el.className = clase;
            el.textContent = texto;
            return el;
        };
        info.append(
            crear("pendiente-item__nombre", persona.nombre),
            crear("pendiente-item__detalle", "Números: " + persona.numeros.join(", ")));
        item.append(info, crear("pendiente-item__monto",
            "$" + (persona.numeros.length * rifa.precio).toLocaleString("es-CL")));
        lista.appendChild(item);
    });
}

onAuthStateChanged(auth, async function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }

    uidActual = user.uid;
    rolActual = await cargarRolUsuario(user);
    aplicarPermisosNavbar(rolActual);

    if (rolActual === "tesorera") {
        window.location.replace("./calendario.html");
        return;
    }

    if (rolActual === "admin") {
        const menuEditar = document.getElementById("menu-editar-rifa");
        if (menuEditar) menuEditar.classList.remove("d-none");
    }

    cargarRifa();
});

setInterval(revisarCierre, 30000);
