// ===== Ventana: jóvenes no inscritos =====
// actuales: nombres ya guardados. alTerminar: recibe la lista final de nombres
function preguntarNoInscritos(actuales, alTerminar) {
    const nombres = actuales.slice();

    const ventana = document.createElement("dialog");
    ventana.className = "ventana";
    ventana.innerHTML =
        '<form>' +
            '<h2>¿Un joven no inscrito participó?</h2>' +
            '<input type="text" placeholder="Nombre y apellido" aria-label="Nombre y apellido">' +
            '<ul></ul>' +
            '<div class="ventana__fila">' +
                '<button class="boton" type="submit">Agregar</button>' +
                '<button class="boton ventana__terminar" type="button"></button>' +
            '</div>' +
        '</form>';

    const campo = ventana.querySelector("input");
    const listaNombres = ventana.querySelector("ul");
    const terminar = ventana.querySelector(".ventana__terminar");

    function dibujar() {
        listaNombres.replaceChildren();
        nombres.forEach(function (nombre, posicion) {
            const item = document.createElement("li");
            const quitar = document.createElement("button");
            quitar.type = "button";
            quitar.textContent = "Quitar";
            quitar.addEventListener("click", function () {
                nombres.splice(posicion, 1);
                dibujar();
            });
            item.append(nombre, quitar);
            listaNombres.appendChild(item);
        });
        terminar.textContent = nombres.length ? "Listo" : "No participó ninguno";
    }

    function agregar() {
        const nombre = campo.value.trim();
        if (!nombre) return;
        nombres.push(nombre);
        campo.value = "";
        dibujar();
    }

    ventana.querySelector("form").addEventListener("submit", function (e) {
        e.preventDefault();
        agregar();
    });

    terminar.addEventListener("click", function () {
        agregar(); // por si escribió un nombre y no tocó "Agregar"
        ventana.close();
        ventana.remove();
        alTerminar(nombres);
    });

    // la tecla Escape no cierra la ventana sin guardar
    ventana.addEventListener("cancel", e => e.preventDefault());

    document.body.appendChild(ventana);
    dibujar();
    ventana.showModal();
}