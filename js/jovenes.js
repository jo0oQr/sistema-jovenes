// ===== Jóvenes =====

// Jóvenes registrados (persistidos en localStorage vía datos.js)
let jovenes = obtenerJovenes();

const MESES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic"];

const inputBuscar = document.getElementById("buscar-joven");
const lista = document.getElementById("lista-jovenes");
const btnNuevo = document.getElementById("btn-nuevo-joven");
const form = document.getElementById("form-joven");
const tituloForm = document.getElementById("titulo-form");
const btnCancelar = document.getElementById("btn-cancelar");
let idEditando = null; // null = joven nuevo

function formatearFecha(fechaTexto) {
    if (!fechaTexto) return "";
    const partes = fechaTexto.split("-");
    const mes = MESES_CORTO[Number(partes[1]) - 1] || "";
    return Number(partes[2]) + " " + mes + " " + partes[0];
}

// Abre el formulario vacío (nuevo) o con los datos del joven (editar)
function abrirFormulario(joven) {
    form.reset();
    idEditando = joven ? joven.id : null;
    tituloForm.textContent = joven ? "Editar joven" : "Nuevo joven";
    if (joven) {
        form.elements.nombre.value = joven.nombre;
        form.elements.apellido.value = joven.apellido;
        form.elements.nacimiento.value = joven.nacimiento;
    }
    form.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function cerrarFormulario() {
    form.hidden = true;
    idEditando = null;
}

function dibujarLista() {
    lista.replaceChildren();
    const filtro = inputBuscar.value.trim().toLowerCase();

    const filtrados = jovenes.filter(function (j) {
        return j.nombre.toLowerCase().includes(filtro);
    });

    if (filtrados.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "lista-vacia";
        vacio.textContent = "No se encontraron jóvenes.";
        lista.appendChild(vacio);
        return;
    }

    filtrados.forEach(function (joven) {
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta joven";

        const info = document.createElement("div");
        info.className = "joven__info";

        const nombre = document.createElement("strong");
        nombre.textContent = nombreCompleto(joven);

        const nacimiento = document.createElement("small");
        nacimiento.textContent = "Nacimiento: " + formatearFecha(joven.nacimiento);

        info.append(nombre, nacimiento);

        const acciones = document.createElement("div");
        acciones.className = "joven__acciones";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn-accion";
        btnEditar.textContent = "Editar";
        btnEditar.addEventListener("click", function () {
            // Más adelante: abrir formulario de edición
            abrirFormulario(joven);
        });

        const btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.className = "btn-accion btn-accion--eliminar";
        btnEliminar.textContent = "Eliminar";
        btnEliminar.addEventListener("click", function () {
            if (confirm("¿Eliminar a " + joven.nombre + "?")) {
                jovenes = jovenes.filter(function (item) {
                    return item.id !== joven.id;
                });
                guardarJovenes(jovenes);
                if (idEditando === joven.id) cerrarFormulario();
                dibujarLista();
            }
        });

        acciones.append(btnEditar, btnEliminar);
        tarjeta.append(info, acciones);
        lista.appendChild(tarjeta);
    });
}

inputBuscar.addEventListener("input", dibujarLista);

btnNuevo.addEventListener("click", function () {
    abrirFormulario(null);
});

btnCancelar.addEventListener("click", cerrarFormulario);

form.addEventListener("submit", function (e) {
    e.preventDefault();
    const datos = {
        nombre: form.elements.nombre.value.trim(),
        apellido: form.elements.apellido.value.trim(),
        nacimiento: form.elements.nacimiento.value
    };
    if (!datos.nombre || !datos.apellido) return;

    if (idEditando === null) {
        jovenes.push({ id: Date.now(), ...datos });
    } else {
        jovenes = jovenes.map(function (j) {
            return j.id === idEditando ? { ...j, ...datos } : j;
        });
    }
    guardarJovenes(jovenes);
    cerrarFormulario();
    dibujarLista();
});

dibujarLista();
