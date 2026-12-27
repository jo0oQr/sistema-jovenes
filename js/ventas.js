// ===== Pantalla ventas: cambio entre rifas y platos únicos =====
const tabRifas = document.getElementById("tab-rifas");
const tabPlatos = document.getElementById("tab-platos");
const listaRifas = document.getElementById("lista-rifas");
const listaPlatos = document.getElementById("lista-platos");
const listaRifasActivas = document.getElementById("lista-rifas-activas");
const subRifas = document.getElementById("sub-rifas");

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// convierte "2026-05-15" en "15 may 2026" o "15 may"
function fechaTexto(fechaIso, conAnio) {
    if (!fechaIso) return "";
    const partes = fechaIso.split("-");
    if (partes.length !== 3) return fechaIso;
    const mes = MESES_CORTOS[Number(partes[1]) - 1] || partes[1];
    return conAnio ? partes[2] + " " + mes + " " + partes[0] : partes[2] + " " + mes;
}

function tituloRifa(rifa) {
    if (rifa.premio && rifa.premio.trim()) {
        const premio = rifa.premio.trim();
        return /^rifa\b/i.test(premio) ? premio : "Rifa " + premio;
    }
    return "Rifa " + fechaCorta(rifa.fecha);
}

function dibujarRifasActivas() {
    listaRifasActivas.replaceChildren();
    const activas = obtenerRifas().filter(r => !estaRifaCerrada(r));

    subRifas.textContent = activas.length === 1 ? "1 activa" : activas.length + " activas";

    if (activas.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "rifas-vacio";
        vacio.textContent = "No hay rifas activas en este momento.";
        listaRifasActivas.appendChild(vacio);
        return;
    }

    activas.forEach(function (rifa) {
        const nombre = tituloRifa(rifa);
        const vendidos = Array.isArray(rifa.numeros) ? rifa.numeros.length : 0;
        const total = Number(rifa.cantidad) || 0;
        const porcentaje = total > 0 ? Math.min(100, Math.round((vendidos / total) * 100)) : 0;

        const tarjeta = document.createElement("article");
        tarjeta.className = "rifa-card";

        tarjeta.innerHTML =
            '<div class="rifa-card__superior">' +
                '<h3 class="rifa-card__titulo">' +
                    '<a class="rifa-card__enlace" href="numeros.html?id=' + rifa.id + '"></a>' +
                '</h3>' +
                '<span class="rifa-card__estado rifa-card__estado--activa">Activa</span>' +
            '</div>' +
            '<p class="rifa-card__sorteo"></p>' +
            '<div class="rifa-card__progreso-texto">' +
                '<span class="rifa-card__progreso-etiqueta">Números vendidos</span>' +
                '<span class="rifa-card__progreso-numeros">' + vendidos + ' / ' + total + '</span>' +
            '</div>' +
            '<div class="rifa-card__barra">' +
                '<div class="rifa-card__barra-relleno" style="width: ' + porcentaje + '%"></div>' +
            '</div>' +
            '<div class="rifa-card__pie">' +
                '<span class="rifa-card__venta"></span>' +
                '<div class="rifa-card__acciones">' +
                    '<svg class="rifa-card__flecha" viewBox="0 0 24 24" aria-hidden="true">' +
                        '<polyline points="9 18 15 12 9 6"></polyline>' +
                    '</svg>' +
                    '<div class="dropdown">' +
                        '<button type="button" class="rifa-card__menu" data-bs-toggle="dropdown" aria-label="Opciones">&#8942;</button>' +
                        '<ul class="dropdown-menu dropdown-menu-end">' +
                            '<li><button type="button" class="dropdown-item">Cerrar rifa</button></li>' +
                        '</ul>' +
                    '</div>' +
                '</div>' +
            '</div>';

        tarjeta.querySelector(".rifa-card__enlace").textContent = nombre;
        tarjeta.querySelector(".rifa-card__sorteo").textContent = "Sorteo " + fechaTexto(rifa.fecha, true);
        tarjeta.querySelector(".rifa-card__venta").textContent =
            "Venta: " + fechaTexto(rifa.ventaInicio, false) + " – " + fechaTexto(rifa.ventaFin, false);

        tarjeta.querySelector(".dropdown-item").addEventListener("click", function () {
            cambiarEstadoRifa(rifa.id, true);
            dibujarRifasActivas();
        });

        listaRifasActivas.appendChild(tarjeta);
    });
}

function seleccionarTipo(tipo) {
    const esRifa = tipo === "rifas";

    tabRifas.classList.toggle("venta-card--activa", esRifa);
    tabPlatos.classList.toggle("venta-card--activa", !esRifa);

    listaRifas.classList.toggle("d-none", !esRifa);
    listaPlatos.classList.toggle("d-none", esRifa);
}

tabRifas.addEventListener("click", () => seleccionarTipo("rifas"));
tabPlatos.addEventListener("click", () => seleccionarTipo("platos"));

dibujarRifasActivas();
setInterval(dibujarRifasActivas, 30000);