// ===== Lista de rifas =====
const listaRifas = document.getElementById("lista-rifas");
const ventanaBorrar = new bootstrap.Modal(document.getElementById("ventana-borrar"));
let rifaPorBorrar = null;

function dibujarRifas() {
    listaRifas.replaceChildren();
    const rifas = obtenerRifas();

    if (rifas.length === 0) {
        listaRifas.textContent = "Todavía no hay rifas registradas.";
        return;
    }

    rifas.forEach(function (rifa) {
        const nombre = "Rifa " + fechaCorta(rifa.fecha);
        const fila = document.createElement("div");
        fila.className = "d-flex gap-2";
        fila.innerHTML =
            '<a class="btn btn-venta flex-grow-1"></a>' +
            '<div class="dropdown">' +
            '<button type="button" class="btn btn-numero" data-bs-toggle="dropdown" aria-label="Opciones">&#8942;</button>' +
            '<ul class="dropdown-menu dropdown-menu-end">' +
            '<li><button type="button" class="dropdown-item">Borrar</button></li>' +
            '</ul></div>';

        const enlace = fila.querySelector("a");
        enlace.href = "numeros.html?id=" + rifa.id;
        enlace.textContent = nombre;

        // al tocar "Borrar" se abre la ventana
        fila.querySelector(".dropdown-item").addEventListener("click", function () {
            rifaPorBorrar = rifa.id;
            document.getElementById("texto-borrar").textContent =
                "¿Deseas borrar la " + nombre + "? Tiene " + rifa.numeros.length +
                " números anotados y no se podrán recuperar.";
            ventanaBorrar.show();
        });

        listaRifas.appendChild(fila);
    });
}

document.getElementById("btn-borrar").addEventListener("click", function () {
    borrarRifa(rifaPorBorrar);
    ventanaBorrar.hide();
    dibujarRifas();
});

dibujarRifas();