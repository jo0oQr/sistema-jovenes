// ===== Calendario =====
// Listas de datos (cargadas desde datos.js)
// Las fechas se guardan como texto "AAAA-MM-DD"
const actividades = obtenerActividades();
const jovenes = obtenerJovenes();

function actividadEnFecha(actividad, fecha) {
    if (actividad.fechaFin) {
        return fecha >= actividad.fecha && fecha <= actividad.fechaFin;
    }
    return actividad.fecha === fecha;
}

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
    "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// ----- estado: qué mes se ve y qué día está seleccionado -----
const hoy = new Date();
let mes = hoy.getMonth();      // 0 = enero
let anio = hoy.getFullYear();
let diaSeleccionado = null;    // texto "AAAA-MM-DD" o null

// ----- elementos del HTML -----
const tituloMes = document.getElementById("titulo-mes");
const resumenMes = document.getElementById("resumen-mes");
const contDias = document.getElementById("cal-dias");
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

        const tieneActividad = actividades.some(a => actividadEnFecha(a, fecha) && a.tipo !== "cumpleanos");
        const tieneCumple = jovenes.some(j => j.nacimiento.slice(5) === fecha.slice(5))
            || actividades.some(a => actividadEnFecha(a, fecha) && a.tipo === "cumpleanos");

        if (new Date(anio, mes, d).getDay() === 5) boton.classList.add("dia--viernes");
        if (tieneActividad) boton.classList.add("dia--actividad");
        if (tieneCumple) boton.classList.add("dia--cumple");
        if (d === hoy.getDate() && mes === hoy.getMonth() && anio === hoy.getFullYear()) boton.classList.add("dia--hoy");
        if (fecha === diaSeleccionado) boton.classList.add("dia--seleccionado");

        // puntos debajo del número según el tipo de evento
        if (tieneActividad || tieneCumple) {
            const puntos = document.createElement("span");
            puntos.className = "dia-puntos";
            puntos.setAttribute("aria-hidden", "true");
            if (tieneActividad) {
                const pAct = document.createElement("span");
                pAct.className = "dia-punto dia-punto--actividad";
                puntos.appendChild(pAct);
            }
            if (tieneCumple) {
                const pCumple = document.createElement("span");
                pCumple.className = "dia-punto dia-punto--cumple";
                puntos.appendChild(pCumple);
            }
            boton.appendChild(puntos);
        }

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

// ----- cumpleaños del mes, con el mismo formato que las actividades -----
function cumplesDelMes() {
    return jovenes
        .filter(j => Number(j.nacimiento.slice(5, 7)) === mes + 1)
        .map(j => ({
            tipo: "cumple-joven",
            fecha: fechaTexto(anio, mes, Number(j.nacimiento.slice(8))),
            titulo: "Cumpleaños: " + nombreCompleto(j)
        }));
}

// ----- lista de actividades (del mes, o del día seleccionado) -----
function dibujarLista() {
    lista.replaceChildren();

    let items;
    if (diaSeleccionado) {
        items = actividades.filter(a => actividadEnFecha(a, diaSeleccionado))
            .concat(cumplesDelMes().filter(c => c.fecha.slice(5) === diaSeleccionado.slice(5)));
        tituloLista.textContent = "Actividades del " + Number(diaSeleccionado.slice(8)) + " de " + MESES[mes].toLowerCase();
    } else {
        const prefijo = anio + "-" + dos(mes + 1);
        items = actividades.filter(a => a.fecha.startsWith(prefijo) || (a.fechaFin && a.fechaFin.startsWith(prefijo)))
            .concat(cumplesDelMes());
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
        // los cumpleaños de los jóvenes son solo informativos (no se presionan)
        const esCumple = a.tipo === "cumple-joven";
        const tarjeta = document.createElement(esCumple ? "div" : "button");
        if (!esCumple) tarjeta.type = "button";
        tarjeta.className = "tarjeta actividad";

        const texto = document.createElement("div");
        const titulo = document.createElement("strong");
        titulo.textContent = a.titulo;
        const detalle = document.createElement("small");
        detalle.textContent = Number(a.fecha.slice(8)) + " " + MESES[mes].toLowerCase().slice(0, 3) + (a.detalle ? " - " + a.detalle : "");
        texto.append(titulo, detalle);

        const flecha = document.createElement("span");
        flecha.textContent = "\u203A";
        flecha.setAttribute("aria-hidden", "true");

        tarjeta.append(texto);
        if (!esCumple) tarjeta.append(flecha);

        // si la tarjeta es de una rifa, al presionarla se abre esa rifa (abierta o cerrada)
        if (a.tipo === "rifa") {
            const rifa = obtenerRifas().find(r => a.id === r.id + 1 || a.id === r.id + 2);
            if (rifa) {
                tarjeta.addEventListener("click", function () {
                    location.href = "numeros.html?id=" + rifa.id;
                });
            }
        }
        // culto y vigilia: el título arriba y el tema abajo
        if ((a.tipo === "reunion" || a.tipo === "vigilia") && a.tema) {
            titulo.textContent = a.tipo === "reunion" ? "Culto de jóvenes" : "Vigilia";
            detalle.textContent = Number(a.fecha.slice(8)) + " " + MESES[mes].toLowerCase().slice(0, 3) + " - Tema: " + a.tema;
        }

        // al presionar una actividad se abre su asistencia
        if (["reunion", "vigilia", "salida", "discipulado", "retiro"].includes(a.tipo)) {
            tarjeta.addEventListener("click", function () {
                location.href = "asistencia.html?id=" + a.id;
            });
        }
        lista.appendChild(tarjeta);
    });
}

// ----- subtítulo resumen del mes (mes/año, actividades y cumpleaños) -----
function dibujarResumenMes() {
    const prefijo = anio + "-" + dos(mes + 1);
    const actividadesMes = actividades.filter(a =>
        a.fecha.startsWith(prefijo) || (a.fechaFin && a.fechaFin.startsWith(prefijo))
    );
    const totalActividades = actividadesMes.filter(a => a.tipo !== "cumpleanos").length;
    const totalCumples = jovenes.filter(j =>
        Number(j.nacimiento.slice(5, 7)) === mes + 1
    ).length + actividadesMes.filter(a => a.tipo === "cumpleanos").length;

    const textoAct = totalActividades === 1 ? "1 actividad" : totalActividades + " actividades";
    const textoCumplesMes = totalCumples + " cumpleaños";
    resumenMes.textContent = MESES[mes] + " " + anio + " \u00B7 " + textoAct + " \u00B7 " + textoCumplesMes;
}

function dibujar() {
    dibujarResumenMes();
    dibujarDias();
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