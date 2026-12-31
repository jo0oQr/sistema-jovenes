// ===== Detalle de una actividad (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    doc,
    getDoc,
    getDocs,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const id = new URLSearchParams(location.search).get("id");
const lista = document.getElementById("lista-asistencia");
const botonEditar = document.getElementById("btn-editar");

let actividad = null;
let jovenes = [];
let editando = false;

const NOMBRES = {
    reunion: "Culto de jóvenes",
    "culto-iglesia": "Culto iglesia",
    vigilia: "Vigilia",
    salida: "Salida",
    discipulado: "Discipulado",
    retiro: "Retiro",
    otra: "Otra"
};

async function cargarActividad() {
    if (!id) {
        location.href = "calendario.html";
        return;
    }

    lista.replaceChildren();
    const cargando = document.createElement("div");
    cargando.className = "cargando";
    cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando actividad...</span>';
    lista.appendChild(cargando);

    try {
        const [snapActividad, snapUsuarios] = await Promise.all([
            getDoc(doc(db, "actividades", id)),
            getDocs(collection(db, "usuarios"))
        ]);

        if (!snapActividad.exists()) {
            location.href = "calendario.html";
            return;
        }

        actividad = { id: snapActividad.id, ...snapActividad.data() };
        jovenes = snapUsuarios.docs.map(docSnap => {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                nombre: data.nombre || "",
                apellido: data.apellido || ""
            };
        });
        jovenes.sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es"));

        document.getElementById("titulo").textContent =
            actividad.tipo === "otra"
                ? (actividad.titulo || actividad.nombreActividad || "Otra")
                : (NOMBRES[actividad.tipo] || actividad.titulo);
        document.getElementById("info").textContent =
            fechaCorta(actividad.fecha) + (actividad.tema ? " - Tema: " + actividad.tema : "");

        const sinAsistencia = actividad.tipo === "culto-iglesia" || actividad.tipo === "otra";

        // los encargados se muestran en culto de jóvenes, vigilia y culto iglesia
        if (actividad.tipo === "reunion" || actividad.tipo === "vigilia") {
            document.getElementById("bloque-encargados").hidden = false;
            document.getElementById("encargados").textContent =
                (actividad.encargados || []).join(", ") || "Sin encargados";
        } else if (actividad.tipo === "culto-iglesia") {
            document.getElementById("bloque-encargados").hidden = false;
            const coord = (actividad.coordinadores || []).join(", ") || "Sin asignar";
            const pred = (actividad.predicadores || []).join(", ") || "Sin asignar";
            document.getElementById("encargados").textContent =
                "Coordina: " + coord + " · Predica: " + pred;
        }

        if (sinAsistencia) {
            // En Culto iglesia y Otra no se registra asistencia
            document.getElementById("bloque-asistencia").hidden = true;
            botonEditar.hidden = true;
        } else {
            dibujarLista(false);
            dibujarNoInscritos();
        }
    } catch (error) {
        console.error("Error al cargar actividad:", error);
        location.href = "calendario.html";
    }
}

// muestra la lista: solo lectura, o con opciones para editar
function dibujarLista(modoEdicion) {
    if (!actividad) return;
    const guardada = actividad.asistencia || {};
    lista.replaceChildren();

    jovenes.forEach(function (joven) {
        const fila = document.createElement("label");
        fila.className = "fila-asistencia";

        const nombre = document.createElement("span");
        nombre.textContent = nombreCompleto(joven);

        let estado;
        if (modoEdicion) {
            estado = document.createElement("select");
            estado.dataset.joven = joven.id;
            estado.add(new Option("Sin marcar", ""));
            ["Fue", "No fue", "Permiso"].forEach(opcion => estado.add(new Option(opcion)));
            estado.value = guardada[joven.id] || "";
        } else {
            estado = document.createElement("span");
            estado.textContent = guardada[joven.id] || "Sin marcar";
        }

        fila.append(nombre, estado);
        lista.appendChild(fila);
    });

    const fueron = jovenes.filter(j => guardada[j.id] === "Fue").length;
    document.getElementById("resumen").textContent = "Fueron " + fueron + " de " + jovenes.length;
}

// Editar asistencia: el mismo botón después sirve para guardar
botonEditar.addEventListener("click", async function () {
    if (!actividad) return;

    if (editando) {
        const asistencia = {};
        lista.querySelectorAll("select").forEach(function (s) {
            if (s.value) asistencia[s.dataset.joven] = s.value;
        });

        try {
            await updateDoc(doc(db, "actividades", actividad.id), { asistencia });
            actividad.asistencia = asistencia;
        } catch (error) {
            console.error("Error al guardar asistencia:", error);
            alert("No se pudo guardar la asistencia.");
            return;
        }
    }

    editando = !editando;
    botonEditar.textContent = editando ? "Guardar asistencia" : "Editar asistencia";
    dibujarLista(editando);

    // después de guardar se pregunta por los jóvenes no inscritos
    if (!editando && Object.keys(actividad.asistencia || {}).length > 0) {
        preguntarNoInscritos(actividad.noInscritos || [], async function (nombres) {
            try {
                await updateDoc(doc(db, "actividades", actividad.id), { noInscritos: nombres });
                actividad.noInscritos = nombres;
                dibujarNoInscritos();
            } catch (error) {
                console.error("Error al guardar no inscritos:", error);
            }
        });
    }
});

// Borrar actividad: primero pregunta
document.getElementById("btn-borrar").addEventListener("click", async function () {
    if (!actividad) return;
    if (!confirm("¿Borrar esta actividad y su asistencia?")) return;

    try {
        await deleteDoc(doc(db, "actividades", actividad.id));
        location.href = "calendario.html";
    } catch (error) {
        console.error("Error al borrar actividad:", error);
        alert("No se pudo borrar la actividad.");
    }
});

// muestra los no inscritos; si no hay ninguno, el cuadro no aparece
function dibujarNoInscritos() {
    if (!actividad) return;
    const nombres = actividad.noInscritos || [];
    const listaNombres = document.getElementById("lista-no-inscritos");
    listaNombres.replaceChildren();
    nombres.forEach(function (nombre) {
        const item = document.createElement("li");
        item.textContent = nombre;
        listaNombres.appendChild(item);
    });
    document.getElementById("bloque-no-inscritos").hidden = nombres.length === 0;
}

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarActividad();
});
