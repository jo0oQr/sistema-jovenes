// ===== Nueva actividad =====

// Jóvenes de prueba: se reemplaza por los jóvenes registrados
const jovenes = ["Lucas Gómez", "Sofía Díaz", "Camila Rojas", "Tomás Herrera", "Valentina Soto", "Matías Pérez"];

const form = document.getElementById("form-actividad");
const botonGuardar = document.getElementById("btn-guardar");
const contenedorChips = document.getElementById("chips");
const NOMBRE_TIPO = { reunion: "reunión", vigilia: "vigilia", salida: "salida" };

// Fecha que llega desde el calendario (?fecha=AAAA-MM-DD)
document.getElementById("fecha").value = new URLSearchParams(location.search).get("fecha") || "";

// Un botón por joven: al tocarlo se marca o desmarca como encargado
jovenes.forEach(function (nombre) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = nombre;
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", function () {
        chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
    });
    contenedorChips.appendChild(chip);
});

// Muestra solo los campos del tipo elegido (los ocultos no se validan ni se envían)
function mostrarCampos() {
    const tipo = form.elements.tipo.value;
    form.querySelectorAll("[data-tipos]").forEach(function (campo) {
        const visible = campo.dataset.tipos.split(" ").includes(tipo);
        campo.hidden = !visible;
        campo.querySelectorAll("input").forEach(function (input) { input.disabled = !visible; });
    });
    botonGuardar.textContent = "Guardar " + NOMBRE_TIPO[tipo];
}

form.addEventListener("change", mostrarCampos);

form.addEventListener("submit", function (e) {
    e.preventDefault();
    const actividad = Object.fromEntries(new FormData(form));
    actividad.encargados = Array.from(document.querySelectorAll('.chip[aria-pressed="true"]'))
        .map(function (chip) { return chip.textContent; });
    console.log(actividad); // después se guarda en Firebase
});

mostrarCampos();