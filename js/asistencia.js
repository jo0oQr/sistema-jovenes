// ===== Detalle de una actividad =====
const id = Number(new URLSearchParams(location.search).get("id"));
const actividad = obtenerActividades().find(a => a.id === id);
const lista = document.getElementById("lista-asistencia");

const NOMBRES = {
    reunion: "Culto de jóvenes",
    vigilia: "Vigilia",
    salida: "Salida",
    discipulado: "Discipulado",
    retiro: "Retiro"
};

if (!actividad) {
    location.href = "calendario.html";
} else {
    document.getElementById("titulo").textContent = NOMBRES[actividad.tipo] || actividad.titulo;
    document.getElementById("info").textContent =
        fechaCorta(actividad.fecha) + (actividad.tema ? " - Tema: " + actividad.tema : "");

    // los encargados se muestran solo en culto de jóvenes y vigilia
    if (actividad.tipo === "reunion" || actividad.tipo === "vigilia") {
        document.getElementById("bloque-encargados").hidden = false;
        document.getElementById("encargados").textContent =
            (actividad.encargados || []).join(", ") || "Sin encargados";
    }

    dibujarLista(false);
}

// muestra la lista: solo lectura, o con opciones para editar
function dibujarLista(editando) {
    const guardada = actividad.asistencia || {};
    const jovenes = obtenerJovenes();
    lista.replaceChildren();

    jovenes.forEach(function (joven) {
        const fila = document.createElement("label");
        fila.className = "fila-asistencia";

        const nombre = document.createElement("span");
        nombre.textContent = nombreCompleto(joven);

        let estado;
        if (editando) {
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
const botonEditar = document.getElementById("btn-editar");
let editando = false;

botonEditar.addEventListener("click", function () {
    if (editando) {
        const asistencia = {};
        lista.querySelectorAll("select").forEach(function (s) {
            if (s.value) asistencia[s.dataset.joven] = s.value;
        });
        guardarAsistencia(actividad.id, asistencia);
        actividad.asistencia = asistencia;
    }
    editando = !editando;
    botonEditar.textContent = editando ? "Guardar asistencia" : "Editar asistencia";
    dibujarLista(editando);

    // después de guardar se pregunta por los jóvenes no inscritos
    if (!editando && Object.keys(actividad.asistencia || {}).length > 0) {
        preguntarNoInscritos(actividad.noInscritos || [], function (nombres) {
            actividad.noInscritos = nombres;
            guardarNoInscritos(actividad.id, nombres);
            dibujarNoInscritos();
        });
    }
});

// Borrar actividad: primero pregunta
document.getElementById("btn-borrar").addEventListener("click", function () {
    if (!confirm("¿Borrar esta actividad y su asistencia?")) return;
    borrarActividad(actividad.id);
    location.href = "calendario.html";
});

// muestra los no inscritos; si no hay ninguno, el cuadro no aparece
function dibujarNoInscritos() {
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

if (actividad) dibujarNoInscritos();