// ===== Rifa: lista de encargados =====
const listaEncargados = document.getElementById("lista-encargados");

obtenerJovenes().forEach(function (joven) {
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

// ===== Editar: se ejecuta al ABRIR la página =====
const formRifa = document.getElementById("form-rifa");
const parametros = new URLSearchParams(location.search);
const rifaEditar = obtenerRifas().find(r => r.id === Number(parametros.get("id")));

if (rifaEditar) {
    const campos = { "fecha-rifa": "fecha", "venta-inicio": "ventaInicio", "venta-fin": "ventaFin",
        "hora-inicio": "horaInicio", "hora-termino": "horaTermino",
        "premio": "premio", "precio": "precio", "cantidad": "cantidad" };
    for (const idCampo in campos) {
        document.getElementById(idCampo).value = rifaEditar[campos[idCampo]];
    }
    document.querySelectorAll('input[name="encargado"]').forEach(function (c) {
        c.checked = rifaEditar.encargados.map(String).includes(String(c.value));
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

// ===== Guardar: se ejecuta al TOCAR el botón =====
formRifa.addEventListener("submit", function (e) {
    e.preventDefault(); // evita que la página se recargue

    const valor = id => document.getElementById(id).value;
    const marcadas = document.querySelectorAll('input[name="encargado"]:checked');

    const rifa = {
        id: rifaEditar ? rifaEditar.id : Date.now(),
        fecha: valor("fecha-rifa"),
        ventaInicio: valor("venta-inicio"),
        ventaFin: valor("venta-fin"),
        horaInicio: valor("hora-inicio"),
        horaTermino: valor("hora-termino"),
        premio: valor("premio"),
        precio: Number(valor("precio")),
        cantidad: Number(valor("cantidad")),
        encargados: Array.from(marcadas).map(c => c.value),
        numeros: rifaEditar ? rifaEditar.numeros : [] // no se pierden las ventas
    };

    // revisiones antes de guardar
    if (rifa.ventaFin < rifa.ventaInicio || rifa.fecha < rifa.ventaFin) {
        alert("Revisa las fechas: inicio de venta, fin de venta y luego la rifa.");
        return;
    }
    if (rifa.encargados.length === 0) {
        alert("Marca al menos un encargado.");
        return;
    }
    const mayorVendido = Math.max(0, ...rifa.numeros.map(v => v.numero));
    if (rifa.cantidad < mayorVendido) {
        alert("Ya está vendido el número " + mayorVendido + ".");
        return;
    }

    guardarRifa(rifa);
    location.href = rifaEditar ? "numeros.html?id=" + rifa.id : "calendario.html";
});