// ===== Nueva actividad (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    getDocs,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let jovenes = [];

const form = document.getElementById("form-actividad");
const botonGuardar = document.getElementById("btn-guardar");
const contenedorChips = document.getElementById("chips");
const contenedorCoordinar = document.getElementById("chips-coordinar");
const contenedorPredicar = document.getElementById("chips-predicar");
const listaAsistencia = document.getElementById("lista-asistencia");
const NOMBRE_TIPO = {
    reunion: "culto de jóvenes",
    "culto-iglesia": "culto iglesia",
    vigilia: "vigilia",
    salida: "salida",
    discipulado: "discipulado",
    retiro: "retiro",
    otra: "otra actividad",
    cumpleanos: "cumpleaños"
};
const TITULO_TIPO = {
    reunion: "Culto de jóvenes",
    "culto-iglesia": "Culto iglesia",
    vigilia: "Vigilia",
    salida: "Salida",
    discipulado: "Discipulado",
    retiro: "Retiro",
    otra: "Otra",
    cumpleanos: "Cumpleaños"
};
const inputFecha = document.getElementById("fecha");
const inputFechaFin = document.getElementById("fecha-fin");

// Fecha que llega desde el calendario (?fecha=AAAA-MM-DD)
inputFecha.value = new URLSearchParams(location.search).get("fecha") || "";
inputFechaFin.min = inputFecha.value;

inputFecha.addEventListener("change", function () {
    inputFechaFin.min = inputFecha.value;
    if (inputFechaFin.value && inputFechaFin.value < inputFecha.value) {
        inputFechaFin.value = inputFecha.value;
    }
});

// Carga los jóvenes desde Firestore para los chips de encargados y la lista de asistencia
async function cargarJovenes() {
    contenedorChips.replaceChildren();
    const cargando = document.createElement("div");
    cargando.className = "cargando";
    cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando jóvenes...</span>';
    contenedorChips.appendChild(cargando);

    try {
        const snapshot = await getDocs(collection(db, "usuarios"));
        jovenes = snapshot.docs
            .filter(docSnap => Boolean(docSnap.data().correo || docSnap.data().uid))
            .map(docSnap => {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    nombre: data.nombre || "",
                    apellido: data.apellido || ""
                };
            });
        jovenes.sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));
        dibujarJovenes();
    } catch (error) {
        console.error("Error al cargar jóvenes:", error);
    }
}

function crearChip(joven, contenedor) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = nombreCompleto(joven);
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", function () {
        chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
    });
    contenedor.appendChild(chip);
}

function dibujarJovenes() {
    contenedorChips.replaceChildren();
    contenedorCoordinar.replaceChildren();
    contenedorPredicar.replaceChildren();
    listaAsistencia.replaceChildren();

    if (jovenes.length === 0) {
        [contenedorChips, contenedorCoordinar, contenedorPredicar].forEach(cont => {
            const aviso = document.createElement("small");
            aviso.textContent = "No hay jóvenes registrados.";
            cont.appendChild(aviso);
        });
        return;
    }

    jovenes.forEach(function (joven) {
        crearChip(joven, contenedorChips);
        crearChip(joven, contenedorCoordinar);
        crearChip(joven, contenedorPredicar);

        // Fila de asistencia
        const fila = document.createElement("label");
        fila.className = "fila-asistencia";

        const nombre = document.createElement("span");
        nombre.textContent = nombreCompleto(joven);

        const selector = document.createElement("select");
        selector.dataset.joven = joven.id;
        selector.add(new Option("Sin marcar", ""));
        ["Fue", "No fue", "Permiso"].forEach(estado => selector.add(new Option(estado)));

        fila.append(nombre, selector);
        listaAsistencia.appendChild(fila);
    });
}

// al presionar el botón aparece la lista
const botonAsistencia = document.getElementById("btn-asistencia");
botonAsistencia.addEventListener("click", function () {
    listaAsistencia.hidden = false;
    botonAsistencia.hidden = true;
});

// Muestra solo los campos del tipo elegido (los ocultos no se validan ni se envían)
function mostrarCampos() {
    const tipo = form.elements.tipo.value;
    form.querySelectorAll("[data-tipos]").forEach(function (campo) {
        const visible = campo.dataset.tipos.split(" ").includes(tipo);
        campo.hidden = !visible;
        campo.querySelectorAll("input").forEach(function (input) { input.disabled = !visible; });
    });
    botonGuardar.textContent = "Guardar " + (NOMBRE_TIPO[tipo] || tipo);
}

form.addEventListener("change", mostrarCampos);

function construirResumen(actividad) {
    if (actividad.tipo === "otra") {
        actividad.titulo = (actividad.nombreActividad || "").trim() || "Otra";
        actividad.detalle = "";
        return;
    }

    const etiqueta = TITULO_TIPO[actividad.tipo] || actividad.tipo;
    const asunto = actividad.festejado || actividad.tema || actividad.lugar || "";
    actividad.titulo = asunto ? etiqueta + ": " + asunto : etiqueta;

    const partes = [];
    if (actividad.horaInicio && actividad.horaFin) {
        partes.push(actividad.horaInicio + " a " + actividad.horaFin);
    } else if (actividad.hora) {
        partes.push(actividad.hora);
    }
    if (actividad.lugar && (actividad.tema || actividad.festejado)) {
        partes.push(actividad.lugar);
    } else if (actividad.encuentro) {
        partes.push("Encuentro: " + actividad.encuentro);
    }
    if (actividad.encargados.length > 0) {
        partes.push("Encargados: " + actividad.encargados.join(", "));
    }
    if (actividad.coordinadores && actividad.coordinadores.length > 0) {
        partes.push("Coordina: " + actividad.coordinadores.join(", "));
    }
    if (actividad.predicadores && actividad.predicadores.length > 0) {
        partes.push("Predica: " + actividad.predicadores.join(", "));
    }
    actividad.detalle = partes.join(" · ") || etiqueta;
}

function obtenerChipsSeleccionados(contenedor) {
    return Array.from(contenedor.querySelectorAll('.chip[aria-pressed="true"]'))
        .map(chip => chip.textContent);
}

form.addEventListener("submit", function (e) {
    e.preventDefault();
    const actividad = Object.fromEntries(new FormData(form));
    const conEncargados = ["reunion", "vigilia", "salida", "retiro"].includes(actividad.tipo);
    actividad.encargados = conEncargados ? obtenerChipsSeleccionados(contenedorChips) : [];

    if (actividad.tipo === "culto-iglesia") {
        actividad.coordinadores = obtenerChipsSeleccionados(contenedorCoordinar);
        actividad.predicadores = obtenerChipsSeleccionados(contenedorPredicar);
        actividad.asistencia = {};
    } else if (actividad.tipo === "otra") {
        actividad.asistencia = {};
    } else {
        actividad.asistencia = {};
        listaAsistencia.querySelectorAll("select").forEach(function (s) {
            if (s.value) actividad.asistencia[s.dataset.joven] = s.value;
        });
    }
    construirResumen(actividad);

    async function guardar(nombres) {
        actividad.noInscritos = nombres;
        botonGuardar.disabled = true;
        try {
            await addDoc(collection(db, "actividades"), {
                ...actividad,
                creadoEn: serverTimestamp()
            });
            location.href = "calendario.html";
        } catch (error) {
            console.error("Error al guardar actividad:", error);
            alert("No se pudo guardar la actividad.");
            botonGuardar.disabled = false;
        }
    }

    // la pregunta aparece solo si se registró asistencia
    if (Object.keys(actividad.asistencia).length > 0) preguntarNoInscritos([], guardar);
    else guardar([]);
});

mostrarCampos();

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarJovenes();
});
