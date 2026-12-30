// ===== Números de la rifa =====
const id = Number(new URLSearchParams(location.search).get("id"));
const rifa = obtenerRifas().find(r => r.id === id);
const cuadricula = document.getElementById("cuadricula");
const campo = idCampo => document.getElementById(idCampo);

if (rifa) {
    campo("titulo-rifa").textContent = "Rifa " + fechaCorta(rifa.fecha);

    const encargadosIds = (rifa.encargados || []).map(String);
    const encargados = obtenerJovenes()
        .filter(j => encargadosIds.includes(String(j.id)))
        .map(nombreCompleto);
    const info = campo("info-rifa");
    info.style.whiteSpace = "pre-line";
    info.textContent = "Fecha: " + fechaCorta(rifa.fecha) +
        "\nPremio: " + rifa.premio +
        "\nValor por número: $" + rifa.precio.toLocaleString("es-CL") +
        "\nEncargados: " + encargados.join(", ");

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
const ventana = new bootstrap.Modal(campo("ventana-venta"));
let numeroElegido = null;

const encargadosRifaIds = rifa ? (rifa.encargados || []).map(String) : [];
obtenerJovenes()
    .filter(j => encargadosRifaIds.includes(String(j.id)))
    .forEach(j => campo("vendedor").add(new Option(nombreCompleto(j), j.id)));

function pintarNumeros() {
    cuadricula.querySelectorAll("button").forEach(function (boton) {
        const venta = rifa.numeros.find(v => v.numero === Number(boton.textContent));
        boton.classList.toggle("vendido", Boolean(venta) && venta.pago !== "Pendiente");
        boton.classList.toggle("pendiente", Boolean(venta) && venta.pago === "Pendiente");
    });
}

function guardarCambios() {
    const lista = obtenerRifas().map(r => r.id === rifa.id ? rifa : r);
    localStorage.setItem(CLAVE_RIFAS, JSON.stringify(lista));
    pintarNumeros();
    dibujarResumen();
    revisarCierre();
    ventana.hide();
}

cuadricula.addEventListener("click", function (e) {
    const boton = e.target.closest("button");
    if (!boton) return;

    numeroElegido = Number(boton.textContent);
    const venta = rifa.numeros.find(v => v.numero === numeroElegido);
    const cerrada = estaRifaCerrada(rifa);
    if (cerrada && !venta) return; // número libre: no hace nada

    campo("form-venta").reset();
    campo("titulo-numero").textContent = "Número " + numeroElegido;
    if (venta) {
        campo("comprador").value = venta.comprador;
        campo("pago").value = venta.pago;
        campo("vendedor").value = venta.vendedor;
    }

    const soloVer = cerrada && venta.pago !== "Pendiente";
    campo("comprador").disabled = cerrada;
    campo("vendedor").disabled = cerrada;
    campo("pago").disabled = soloVer;
    campo("btn-liberar").classList.toggle("d-none", cerrada);
    document.querySelector("#form-venta [type=submit]").classList.toggle("d-none", soloVer);
    ventana.show();
});

campo("form-venta").addEventListener("submit", function (e) {
    e.preventDefault();
    const venta = rifa.numeros.find(v => v.numero === numeroElegido);

    if (estaRifaCerrada(rifa)) {
        if (venta && venta.pago === "Pendiente") venta.pago = campo("pago").value;
    } else {
        rifa.numeros = rifa.numeros.filter(v => v.numero !== numeroElegido);
        rifa.numeros.push({
            numero: numeroElegido,
            comprador: campo("comprador").value.trim(),
            pago: campo("pago").value,
            vendedor: campo("vendedor").value
        });
    }
    guardarCambios();
});

campo("btn-liberar").addEventListener("click", function () {
    if (estaRifaCerrada(rifa)) return;
    if (!confirm("¿Borrar la venta de este número?")) return;
    rifa.numeros = rifa.numeros.filter(v => v.numero !== numeroElegido);
    guardarCambios();
});

// ===== Resumen de plata =====
function dibujarResumen() {
    const contar = pago => rifa.numeros.filter(v => v.pago === pago).length;
    const fila = (texto, pago) =>
        "<div class='d-flex justify-content-between'><span>" + texto +
        " (" + contar(pago) + ")</span><strong>$" +
        (contar(pago) * rifa.precio).toLocaleString("es-CL") + "</strong></div>";

    campo("resumen").innerHTML =
        fila("Efectivo", "Efectivo") +
        fila("Transferencia", "Transferencia") +
        fila("Por cobrar", "Pendiente");
}

// ===== Rifa cerrada: solo lectura y pagos pendientes =====
function revisarCierre() {
    const cerrada = estaRifaCerrada(rifa);
    campo("pagos-pendientes").classList.toggle("d-none", !cerrada);
    document.querySelector(".encabezado .dropdown").classList.toggle("d-none", cerrada);
    if (!cerrada) return;

    campo("titulo-rifa").textContent = "Rifa " + fechaCorta(rifa.fecha) + " (cerrada)";

    const porComprador = new Map();
    rifa.numeros.filter(v => v.pago === "Pendiente").forEach(function (venta) {
        const nombre = (venta.comprador || "Sin nombre").trim();
        const clave = nombre.toLowerCase();
        if (!porComprador.has(clave)) porComprador.set(clave, { nombre: nombre, numeros: [] });
        porComprador.get(clave).numeros.push(venta.numero);
    });

    const lista = campo("lista-pendientes");
    lista.replaceChildren();
    if (porComprador.size === 0) {
        lista.textContent = "No hay pagos pendientes.";
        return;
    }

    porComprador.forEach(function (persona) {
        persona.numeros.sort((a, b) => a - b);
        const item = document.createElement("div");
        item.className = "pendiente-item";
        const info = document.createElement("div");
        info.className = "pendiente-item__info";

        const crear = (clase, texto) => {
            const el = document.createElement("span");
            el.className = clase;
            el.textContent = texto;
            return el;
        };
        info.append(
            crear("pendiente-item__nombre", persona.nombre),
            crear("pendiente-item__detalle", "Números: " + persona.numeros.join(", ")));
        item.append(info, crear("pendiente-item__monto",
            "$" + (persona.numeros.length * rifa.precio).toLocaleString("es-CL")));
        lista.appendChild(item);
    });
}

pintarNumeros();
dibujarResumen();
revisarCierre();
setInterval(revisarCierre, 30000);