// ===== Rifa: crear y editar (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const listaEncargados = document.getElementById("lista-encargados");
const formRifa = document.getElementById("form-rifa");
const btnGuardar = formRifa.querySelector('button[type="submit"]');
const parametros = new URLSearchParams(location.search);
const idEditar = parametros.get("id");

let rifaEditar = null;

async function cargarFormulario() {
    listaEncargados.replaceChildren();
    const cargando = document.createElement("div");
    cargando.className = "cargando";
    cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando jóvenes...</span>';
    listaEncargados.appendChild(cargando);

    try {
        const promesas = [getDocs(collection(db, "usuarios"))];
        if (idEditar) promesas.push(getDoc(doc(db, "rifas", idEditar)));

        const [snapUsuarios, snapRifa] = await Promise.all(promesas);

        const jovenes = snapUsuarios.docs
            .filter(d => Boolean(d.data().correo || d.data().uid))
            .map(d => ({
                id: d.id,
                nombre: d.data().nombre || "",
                apellido: d.data().apellido || ""
            }));
        jovenes.sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));

        listaEncargados.replaceChildren();
        jovenes.forEach(function (joven) {
            const fila = document.createElement("label");
            fila.className = "form-check";

            const casilla = document.createElement("input");
            casilla.type = "checkbox";
            casilla.className = "form-check-input";
            casilla.name = "encargado";
            casilla.value = joven.id;

            fila.append(casilla, " " + nombreCompleto(joven));
            listaEncargados.appendChild(fila);
        });

        if (idEditar && snapRifa && snapRifa.exists()) {
            rifaEditar = { id: snapRifa.id, ...snapRifa.data() };
            const campos = {
                "fecha-rifa": "fecha",
                "venta-inicio": "ventaInicio",
                "venta-fin": "ventaFin",
                "hora-inicio": "horaInicio",
                "hora-termino": "horaTermino",
                "premio": "premio",
                "precio": "precio",
                "cantidad": "cantidad"
            };
            for (const idCampo in campos) {
                document.getElementById(idCampo).value = rifaEditar[campos[idCampo]] || "";
            }
            const encargadosIds = (rifaEditar.encargados || []).map(String);
            document.querySelectorAll('input[name="encargado"]').forEach(function (c) {
                c.checked = encargadosIds.includes(String(c.value));
            });
            document.querySelector(".encabezado h1").textContent = "Editar rifa";

            const grupos = {
                fechas: ["fecha-rifa", "venta-inicio", "venta-fin"],
                horas: ["hora-inicio", "hora-termino"],
                premio: ["premio", "precio"],
                cantidad: ["cantidad"],
                encargados: ["lista-encargados"]
            };
            const elegido = parametros.get("editar");

            if (grupos[elegido]) {
                formRifa.querySelectorAll("input:not([name='encargado']), #lista-encargados")
                    .forEach(function (elemento) {
                        elemento.closest(".col-12, .col-6").hidden = !grupos[elegido].includes(elemento.id);
                    });
            }
        }
    } catch (error) {
        console.error("Error al cargar formulario de rifa:", error);
        listaEncargados.replaceChildren();
        listaEncargados.textContent = "No se pudieron cargar los jóvenes.";
    }
}

formRifa.addEventListener("submit", async function (e) {
    e.preventDefault();

    const valor = id => document.getElementById(id).value;
    const marcadas = document.querySelectorAll('input[name="encargado"]:checked');

    const datosRifa = {
        fecha: valor("fecha-rifa"),
        ventaInicio: valor("venta-inicio"),
        ventaFin: valor("venta-fin"),
        horaInicio: valor("hora-inicio"),
        horaTermino: valor("hora-termino"),
        premio: valor("premio").trim(),
        precio: Number(valor("precio")),
        cantidad: Number(valor("cantidad")),
        encargados: Array.from(marcadas).map(c => c.value),
        numeros: rifaEditar && Array.isArray(rifaEditar.numeros) ? rifaEditar.numeros : [],
        cerrada: rifaEditar ? Boolean(rifaEditar.cerrada) : false
    };

    if (datosRifa.ventaFin < datosRifa.ventaInicio || datosRifa.fecha < datosRifa.ventaFin) {
        alert("Revisa las fechas: inicio de venta, fin de venta y luego la rifa.");
        return;
    }
    if (datosRifa.encargados.length === 0) {
        alert("Marca al menos un encargado.");
        return;
    }
    const mayorVendido = Math.max(0, ...datosRifa.numeros.map(v => v.numero));
    if (datosRifa.cantidad < mayorVendido) {
        alert("Ya está vendido el número " + mayorVendido + ".");
        return;
    }

    btnGuardar.disabled = true;

    try {
        if (rifaEditar) {
            await updateDoc(doc(db, "rifas", rifaEditar.id), datosRifa);
            location.href = "numeros.html?id=" + rifaEditar.id;
        } else {
            await addDoc(collection(db, "rifas"), {
                ...datosRifa,
                creadoEn: serverTimestamp()
            });
            location.href = "calendario.html";
        }
    } catch (error) {
        console.error("Error al guardar rifa:", error);
        alert("No se pudo guardar la rifa.");
        btnGuardar.disabled = false;
    }
});

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarFormulario();
});
