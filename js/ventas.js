// ===== Pantalla ventas: cambio entre rifas y platos únicos =====
const tabRifas = document.getElementById("tab-rifas");
const tabPlatos = document.getElementById("tab-platos");
const listaRifas = document.getElementById("lista-rifas");
const listaPlatos = document.getElementById("lista-platos");

function seleccionarTipo(tipo) {
    const esRifa = tipo === "rifas";

    tabRifas.classList.toggle("venta-card--activa", esRifa);
    tabPlatos.classList.toggle("venta-card--activa", !esRifa);

    listaRifas.classList.toggle("d-none", !esRifa);
    listaPlatos.classList.toggle("d-none", esRifa);
}

tabRifas.addEventListener("click", () => seleccionarTipo("rifas"));
tabPlatos.addEventListener("click", () => seleccionarTipo("platos"));