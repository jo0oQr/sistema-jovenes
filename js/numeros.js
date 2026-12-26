// ===== Números de la rifa =====
const id = Number(new URLSearchParams(location.search).get("id"));
const rifa = obtenerRifas().find(r => r.id === id);
const cuadricula = document.getElementById("cuadricula");

if (rifa) {
    document.getElementById("titulo-rifa").textContent = "Rifa " + fechaCorta(rifa.fecha);

    const encargados = obtenerJovenes()
        .filter(j => rifa.encargados.includes(j.id))
        .map(nombreCompleto);
    const info = document.getElementById("info-rifa");
    info.style.whiteSpace = "pre-line"; // respeta los saltos de línea
    info.textContent = "Fecha: " + fechaCorta(rifa.fecha) +
        "\nPremio: " + rifa.premio +
        "\nValor por número: $" + rifa.precio.toLocaleString("es-CL") +
        "\nEncargados: " + encargados.join(", ");

    // cada opción del menú abre el formulario en esa parte
    document.querySelectorAll("[data-editar]").forEach(function (opcion) {
        opcion.href = "rifas.html?id=" + rifa.id + "&editar=" + opcion.dataset.editar;
    });

    for (let n = 1; n <= rifa.cantidad; n++) {
        const columna = document.createElement("div");
        columna.className = "col";

        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "btn btn-numero w-100";
        boton.textContent = n;

        columna.appendChild(boton);
        cuadricula.appendChild(columna);
    }
}

// ===== Anotar ventas =====
const ventana = new bootstrap.Modal(document.getElementById("ventana-venta"));
const campo = idCampo => document.getElementById(idCampo);
let numeroElegido = null;

// vendedores: solo los encargados de esta rifa
obtenerJovenes()
    .filter(j => rifa.encargados.includes(j.id))
    .forEach(j => campo("vendedor").add(new Option(nombreCompleto(j), j.id)));

// marca los números ya vendidos
function pintarNumeros() {
    cuadricula.querySelectorAll("button").forEach(function (boton) {
        const venta = rifa.numeros.find(v => v.numero === Number(boton.textContent));
        boton.classList.toggle("vendido", Boolean(venta) && venta.pago !== "Pendiente");
        boton.classList.toggle("pendiente", Boolean(venta) && venta.pago === "Pendiente");
    });
}

// guarda los cambios de esta rifa
function guardarCambios() {
    const lista = obtenerRifas().map(r => r.id === rifa.id ? rifa : r);
    localStorage.setItem(CLAVE_RIFAS, JSON.stringify(lista));
    pintarNumeros();
    dibujarResumen(); // actualiza los totales
    dibujarPendientes();
    ventana.hide();
}

// al tocar un número se abre la ventana
cuadricula.addEventListener("click", function (e) {
    const boton = e.target.closest("button");
    if (!boton) return;

    numeroElegido = Number(boton.textContent);
    campo("form-venta").reset();
    campo("titulo-numero").textContent = "Número " + numeroElegido;

    const venta = rifa.numeros.find(v => v.numero === numeroElegido);
    if (venta) {
        campo("comprador").value = venta.comprador;
        campo("pago").value = venta.pago;
        campo("vendedor").value = venta.vendedor;
    }
    ventana.show();
});

campo("form-venta").addEventListener("submit", function (e) {
    e.preventDefault();
    rifa.numeros = rifa.numeros.filter(v => v.numero !== numeroElegido);
    rifa.numeros.push({
        numero: numeroElegido,
        comprador: campo("comprador").value.trim(),
        pago: campo("pago").value,
        vendedor: Number(campo("vendedor").value)
    });
    guardarCambios();
});

campo("btn-liberar").addEventListener("click", function () {
    if (!confirm("¿Borrar la venta de este número?")) return;
    rifa.numeros = rifa.numeros.filter(v => v.numero !== numeroElegido);
    guardarCambios();
});

pintarNumeros();

// ===== Resumen de plata =====
function dibujarResumen() {
    const contar = pago => rifa.numeros.filter(v => v.pago === pago).length;
    const fila = (texto, pago) =>
        "<div class='d-flex justify-content-between'><span>" + texto +
        " (" + contar(pago) + ")</span><strong>$" +
        (contar(pago) * rifa.precio).toLocaleString("es-CL") + "</strong></div>";

    document.getElementById("resumen").innerHTML =
        fila("Efectivo", "Efectivo") +
        fila("Transferencia", "Transferencia") +
        fila("Por cobrar", "Pendiente");
}

dibujarResumen();

// ===== Pagos pendientes (cuando la rifa está cerrada) =====
function dibujarPendientes() {
    const seccion = document.getElementById("pagos-pendientes");
    const lista = document.getElementById("lista-pendientes");
    if (!rifa || !estaRifaCerrada(rifa)) {
        seccion.classList.add("d-none");
        return;
    }

    seccion.classList.remove("d-none");
    lista.replaceChildren();

    const pendientes = rifa.numeros.filter(v => v.pago === "Pendiente");
    if (pendientes.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "pendientes-vacio";
        vacio.textContent = "No hay pagos pendientes.";
        lista.appendChild(vacio);
        return;
    }

    // agrupa los números pendientes por comprador
    const porComprador = new Map();
    pendientes.forEach(function (venta) {
        const nombre = (venta.comprador || "Sin nombre").trim();
        const clave = nombre.toLowerCase();
        if (!porComprador.has(clave)) {
            porComprador.set(clave, { nombre: nombre, numeros: [] });
        }
        porComprador.get(clave).numeros.push(venta.numero);
    });

    porComprador.forEach(function (persona) {
        persona.numeros.sort((a, b) => a - b);
        const monto = persona.numeros.length * rifa.precio;
        const etiquetaNumeros = persona.numeros.length === 1 ? "Número " : "Números ";

        const item = document.createElement("div");
        item.className = "pendiente-item";

        const info = document.createElement("div");
        info.className = "pendiente-item__info";

        const nombreEl = document.createElement("span");
        nombreEl.className = "pendiente-item__nombre";
        nombreEl.textContent = persona.nombre;

        const detalleEl = document.createElement("span");
        detalleEl.className = "pendiente-item__detalle";
        detalleEl.textContent = etiquetaNumeros + persona.numeros.join(", ");

        const montoEl = document.createElement("span");
        montoEl.className = "pendiente-item__monto";
        montoEl.textContent = "$" + monto.toLocaleString("es-CL");

        info.append(nombreEl, detalleEl);
        item.append(info, montoEl);
        lista.appendChild(item);
    });
}

dibujarPendientes();