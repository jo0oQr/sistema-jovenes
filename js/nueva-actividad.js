// ===== Nueva actividad =====

// Jóvenes registrados (cargados desde datos.js)
const jovenes = obtenerJovenes();

const form = document.getElementById("form-actividad");
const botonGuardar = document.getElementById("btn-guardar");
const contenedorChips = document.getElementById("chips");
const NOMBRE_TIPO = {
    reunion: "culto de jóvenes",
    vigilia: "vigilia",
    salida: "salida",
    discipulado: "discipulado",
    retiro: "retiro",
    cumpleanos: "cumpleaños"
};
const TITULO_TIPO = {
    reunion: "Culto de jóvenes",
    vigilia: "Vigilia",
    salida: "Salida",
    discipulado: "Discipulado",
    retiro: "Retiro",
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

// Un botón por joven: al tocarlo se marca o desmarca como encargado
if (jovenes.length === 0) {
    const aviso = document.createElement("small");
    aviso.textContent = "No hay jóvenes registrados.";
    contenedorChips.appendChild(aviso);
} else {
    jovenes.forEach(function (joven) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip";
        chip.textContent = nombreCompleto(joven);
        chip.setAttribute("aria-pressed", "false");
        chip.addEventListener("click", function () {
            chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
        });
        contenedorChips.appendChild(chip);
    });
}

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
    actividad.detalle = partes.join(" · ") || etiqueta;
}

form.addEventListener("submit", function (e) {
    e.preventDefault();
    const actividad = Object.fromEntries(new FormData(form));
    actividad.id = Date.now();
    actividad.encargados = Array.from(document.querySelectorAll('.chip[aria-pressed="true"]'))
        .map(function (chip) { return chip.textContent; });
    construirResumen(actividad);
    agregarActividad(actividad);
    location.href = "calendario.html";
});

mostrarCampos();