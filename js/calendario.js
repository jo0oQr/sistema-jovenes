// ===== Calendario =====
// Listas de datos (después se llenan desde Firebase)
// Las fechas se guardan como texto "AAAA-MM-DD"
const actividades = [];
const jovenes = [];

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
    "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// ----- estado: qué mes se ve y qué día está seleccionado -----
const hoy = new Date();
let mes = hoy.getMonth();      // 0 = enero
let anio = hoy.getFullYear();
let diaSeleccionado = null;    // texto "AAAA-MM-DD" o null

// ----- elementos del HTML -----
const tituloMes = document.getElementById("titulo-mes");
const contDias = document.getElementById("cal-dias");
const textoCumples = document.getElementById("cal-cumples");
const tituloLista = document.getElementById("titulo-lista");
const lista = document.getElementById("lista-actividades");

// ----- utilidades -----
function dos(n) { return String(n).padStart(2, "0"); }
function fechaTexto(a, m, d) { return a + "-" + dos(m + 1) + "-" + dos(d); }

// ----- dibujar los días del mes -----
function dibujarDias() {
    contDias.replaceChildren();
    tituloMes.textContent = MESES[mes] + " " + anio;

    // Cuántas celdas vacías van antes del día 1 (la semana parte en lunes)
    const primerDia = (new Date(anio, mes, 1).getDay() + 6) % 7;
    const totalDias = new Date(anio, mes + 1, 0).getDate();

    for (let i = 0; i < primerDia; i++) {
        const vacio = document.createElement("span");
        vacio.className = "dia dia--vacio";
        contDias.appendChild(vacio);
    }

    for (let d = 1; d <= totalDias; d++) {
        const fecha = fechaTexto(anio, mes, d);
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "dia";
        boton.textContent = d;

        if (new Date(anio, mes, d).getDay() === 5) boton.classList.add("dia--viernes");
        if (actividades.some(a => a.fecha === fecha)) boton.classList.add("dia--actividad");
        if (jovenes.some(j => j.nacimiento.slice(5) === fecha.slice(5))) boton.classList.add("dia--cumple");
        if (d === hoy.getDate() && mes === hoy.getMonth() && anio === hoy.getFullYear()) boton.classList.add("dia--hoy");
        if (fecha === diaSeleccionado) boton.classList.add("dia--seleccionado");

        // al tocar un día: se selecciona (tocar de nuevo lo quita)
        boton.addEventListener("click", function () {
            diaSeleccionado = (diaSeleccionado === fecha) ? null : fecha;
            document.getElementById("btn-nueva").addEventListener("click", function () {
                location.href = "nueva-actividad.html" + (diaSeleccionado ? "?fecha=" + diaSeleccionado : "");
            });

            dibujar();
        });

        contDias.appendChild(boton);
    }
}

// ----- texto de cumpleaños del mes -----
function dibujarCumples() {
    const delMes = jovenes.filter(j => Number(j.nacimiento.slice(5, 7)) === mes + 1);
    if (delMes.length === 0) {
        textoCumples.hidden = true;
        return;
    }
    const partes = delMes.map(j =>
        j.nombre + " (" + Number(j.nacimiento.slice(8)) + " " + MESES[mes].toLowerCase().slice(0, 3) + ")");
    textoCumples.textContent = "Cumpleaños: " + partes.join(", ");
    textoCumples.hidden = false;
}

// ----- lista de actividades (del mes, o del día seleccionado) -----
function dibujarLista() {
    lista.replaceChildren();

    let items;
    if (diaSeleccionado) {
        items = actividades.filter(a => a.fecha === diaSeleccionado);
        tituloLista.textContent = "Actividades del " + Number(diaSeleccionado.slice(8)) + " de " + MESES[mes].toLowerCase();
    } else {
        const prefijo = anio + "-" + dos(mes + 1);
        items = actividades.filter(a => a.fecha.startsWith(prefijo));
        tituloLista.textContent = "Actividades de " + MESES[mes].toLowerCase();
    }
    items.sort((a, b) => a.fecha.localeCompare(b.fecha));

    if (items.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "lista-vacia";
        vacio.textContent = "No hay actividades programadas.";
        lista.appendChild(vacio);
        return;
    }

    items.forEach(function (a) {
        const tarjeta = document.createElement("button");
        tarjeta.type = "button";
        tarjeta.className = "tarjeta actividad";

        const texto = document.createElement("div");
        const titulo = document.createElement("strong");
        titulo.textContent = a.titulo;
        const detalle = document.createElement("small");
        detalle.textContent = Number(a.fecha.slice(8)) + " " + MESES[mes].toLowerCase().slice(0, 3) + " - " + a.detalle;
        texto.append(titulo, detalle);

        const flecha = document.createElement("span");
        flecha.textContent = "\u203A";
        flecha.setAttribute("aria-hidden", "true");

        tarjeta.append(texto, flecha);
        // Más adelante: abrir el detalle de la actividad
        lista.appendChild(tarjeta);
    });
}

function dibujar() {
    dibujarDias();
    dibujarCumples();
    dibujarLista();
}

// ----- cambiar de mes -----
function cambiarMes(cambio) {
    mes += cambio;
    if (mes < 0) { mes = 11; anio--; }
    if (mes > 11) { mes = 0; anio++; }
    diaSeleccionado = null;
    document.getElementById("btn-nueva").addEventListener("click", function () {
        location.href = "nueva-actividad.html" + (diaSeleccionado ? "?fecha=" + diaSeleccionado : "");
    });

    dibujar();
}

document.getElementById("mes-anterior").addEventListener("click", () => cambiarMes(-1));
document.getElementById("mes-siguiente").addEventListener("click", () => cambiarMes(1));

document.getElementById("btn-nueva").addEventListener("click", function () {
    location.href = "nueva-actividad.html" + (diaSeleccionado ? "?fecha=" + diaSeleccionado : "");
});

dibujar();