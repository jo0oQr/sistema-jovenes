// ===== Jóvenes =====

// Jóvenes registrados (persistidos en localStorage vía datos.js)
let jovenes = obtenerJovenes();

const MESES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic"];

const inputBuscar = document.getElementById("buscar-joven");
const lista = document.getElementById("lista-jovenes");
const btnNuevo = document.getElementById("btn-nuevo-joven");

function formatearFecha(fechaTexto) {
    if (!fechaTexto) return "";
    const partes = fechaTexto.split("-");
    const mes = MESES_CORTO[Number(partes[1]) - 1] || "";
    return Number(partes[2]) + " " + mes + " " + partes[0];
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
        nombre.textContent = joven.nombre;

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
            console.log("Editar joven:", joven);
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
    // Más adelante: abrir formulario para agregar un nuevo joven
    console.log("Nuevo joven");
});

dibujarLista();
