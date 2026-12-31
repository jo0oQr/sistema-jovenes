// ===== Calendario =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, doc, getDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { resolverRol, aplicarPermisosNavbar, leerCache, guardarCache } from "./roles.js";

const CLAVE_CACHE_CALENDARIO = "sj_cache_calendario";
const bienvenidaUsuario = document.getElementById("bienvenida-usuario");
let rolActual = sessionStorage.getItem("sj_rol_actual") || "joven";
let uidActual = null;

// Listas de datos (cargadas desde caché instantánea y actualizadas con Firestore)
const cacheInicial = leerCache(CLAVE_CACHE_CALENDARIO);
let actividades = Array.isArray(cacheInicial?.actividades) ? cacheInicial.actividades : [];
let jovenes = Array.isArray(cacheInicial?.jovenes) ? cacheInicial.jovenes : [];
if (bienvenidaUsuario && cacheInicial?.bienvenida) {
    bienvenidaUsuario.textContent = cacheInicial.bienvenida;
}
if (rolActual !== "admin") {
    const btnNuevaInit = document.getElementById("btn-nueva");
    if (btnNuevaInit) btnNuevaInit.style.display = "none";
}

// Carga las actividades y los jóvenes registrados desde Firestore
async function cargarDatosCalendario() {
    const listaAct = document.getElementById("lista-actividades");
    if (listaAct && actividades.length === 0 && jovenes.length === 0) {
        listaAct.replaceChildren();
        const cargando = document.createElement("div");
        cargando.className = "cargando";
        cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando actividades...</span>';
        listaAct.appendChild(cargando);
    }

    try {
        const [snapActividades, snapUsuarios, snapRifas, snapPlatos] = await Promise.all([
            getDocs(collection(db, "actividades")),
            getDocs(collection(db, "usuarios")),
            getDocs(collection(db, "rifas")),
            getDocs(collection(db, "platos"))
        ]);

        const actividadesDb = snapActividades.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        // Incluye cada rifa desde Firestore como una sola actividad en el calendario
        const marcasRifas = snapRifas.docs.map(docSnap => {
            const rifa = docSnap.data();
            const premio = (rifa.premio || "").trim();
            const nombre = premio
                ? (/^rifa\b/i.test(premio) ? premio : "Rifa " + premio)
                : "Rifa " + fechaCorta(rifa.fecha);

            return {
                id: "rifa_" + docSnap.id,
                rifaId: docSnap.id,
                tipo: "rifa",
                fecha: rifa.ventaInicio || rifa.fecha,
                fechaLimite: rifa.ventaFin || rifa.fecha,
                horaLimite: rifa.horaTermino || "23:59:59",
                cerrada: Boolean(rifa.cerrada),
                titulo: nombre,
                encargados: Array.isArray(rifa.encargados) ? rifa.encargados : [],
                detalle: "Inicio: " + fechaCorta(rifa.ventaInicio) + " · Hasta: " + fechaCorta(rifa.ventaFin)
            };
        });
        // Incluye cada plato único desde Firestore como una actividad en el calendario
        const marcasPlatos = snapPlatos.docs.map(docSnap => {
            const plato = docSnap.data();
            const nombre = (plato.nombre || "Plato único").trim();

            return {
                id: "plato_" + docSnap.id,
                platoId: docSnap.id,
                tipo: "plato",
                fecha: plato.ventaInicio || plato.fecha,
                fechaLimite: plato.ventaFin || plato.fecha,
                horaLimite: plato.horaTermino || "23:59:59",
                cerrada: Boolean(plato.cerrado || plato.cerrada),
                titulo: nombre,
                detalle: "Inicio: " + fechaCorta(plato.ventaInicio) + " · Entrega: " + fechaCorta(plato.fecha)
            };
        });
        actividades = actividadesDb.concat(marcasRifas, marcasPlatos);

        jovenes = snapUsuarios.docs.map(docSnap => {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                nombre: data.nombre || "",
                apellido: data.apellido || "",
                nacimiento: data.fechaNacimiento || data.nacimiento || ""
            };
        });

        guardarJovenes(jovenes);
        guardarCache(CLAVE_CACHE_CALENDARIO, {
            actividades: actividades,
            jovenes: jovenes,
            bienvenida: bienvenidaUsuario ? bienvenidaUsuario.textContent : ""
        });
        dibujar();
    } catch (error) {
        console.error("Error al cargar datos del calendario:", error);
    }
}

// Verifica sesión y que el usuario haya pasado por crear-usuario.html
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }

    try {
        const snapUsuario = await getDoc(doc(db, "usuarios", user.uid));
        if (!snapUsuario.exists()) {
            window.location.href = "./crear-usuario.html";
            return;
        }

        const datos = snapUsuario.data();
        uidActual = user.uid;
        rolActual = resolverRol(user, datos);
        aplicarPermisosNavbar(rolActual);

        if (rolActual !== "admin") {
            const btnNueva = document.getElementById("btn-nueva");
            if (btnNueva) btnNueva.style.display = "none";
        } else {
            const btnNueva = document.getElementById("btn-nueva");
            if (btnNueva) btnNueva.style.display = "";
        }

        if (bienvenidaUsuario && datos.nombre) {
            bienvenidaUsuario.textContent = "Bienvenid@ " + datos.nombre + "!";
        }

        await cargarDatosCalendario();
    } catch (error) {
        console.error("Error al cargar perfil de usuario:", error);
    }
});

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
const contadorLista = document.getElementById("contador-lista");
const btnVerMes = document.getElementById("btn-ver-mes");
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

// ----- metadatos visuales por tipo de actividad -----
const INFO_TIPO = {
    reunion: { etiqueta: "Culto", clase: "actividad--reunion", icono: "usuarios" },
    "culto-iglesia": { etiqueta: "Culto iglesia", clase: "actividad--reunion", icono: "usuarios" },
    vigilia: { etiqueta: "Vigilia", clase: "actividad--vigilia", icono: "luna" },
    salida: { etiqueta: "Salida", clase: "actividad--salida", icono: "pin" },
    discipulado: { etiqueta: "Discipulado", clase: "actividad--discipulado", icono: "libro" },
    retiro: { etiqueta: "Retiro", clase: "actividad--retiro", icono: "montana" },
    otra: { etiqueta: "Otra", clase: "actividad--reunion", icono: "calendario" },
    rifa: { etiqueta: "Rifa", clase: "actividad--rifa", icono: "ticket" },
    plato: { etiqueta: "Plato único", clase: "actividad--plato", icono: "plato" },
    cumpleanos: { etiqueta: "Cumpleaños", clase: "actividad--cumple", icono: "pastel" },
    "cumple-joven": { etiqueta: "Cumpleaños", clase: "actividad--cumple", icono: "pastel" }
};

function crearIconoSvg(nombre) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");

    const rutas = {
        usuarios: ["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
        luna: ["M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"],
        pin: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z", "M12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
        libro: ["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"],
        montana: ["M8 3l4 8 5-5 5 15H2L8 3z"],
        ticket: ["M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z", "M13 5v2", "M13 17v2", "M13 11v2"],
        plato: ["M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2", "M7 2v20", "M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"],
        pastel: ["M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8", "M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1", "M2 21h20", "M12 11V7", "M12 4.5v.01"],
        calendario: ["M8 2v4", "M16 2v4", "M3 10h18", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"]
    };

    const listaRutas = rutas[nombre] || rutas.calendario;
    listaRutas.forEach(d => {
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", d);
        svg.appendChild(path);
    });
    return svg;
}

// ----- lista de actividades (del mes, o del día seleccionado) -----
function dibujarLista() {
    lista.replaceChildren();

    let items;
    if (diaSeleccionado) {
        items = actividades.filter(a => actividadEnFecha(a, diaSeleccionado))
            .concat(cumplesDelMes().filter(c => c.fecha.slice(5) === diaSeleccionado.slice(5)));
        tituloLista.textContent = "Actividades del " + Number(diaSeleccionado.slice(8)) + " de " + MESES[mes].toLowerCase();
        btnVerMes.hidden = false;
    } else {
        const prefijo = anio + "-" + dos(mes + 1);
        items = actividades.filter(a => a.fecha.startsWith(prefijo) || (a.fechaFin && a.fechaFin.startsWith(prefijo)))
            .concat(cumplesDelMes());
        tituloLista.textContent = "Actividades de " + MESES[mes].toLowerCase();
        btnVerMes.hidden = true;
    }
    items.sort((a, b) => a.fecha.localeCompare(b.fecha));

    if (items.length > 0) {
        contadorLista.textContent = items.length;
        contadorLista.hidden = false;
    } else {
        contadorLista.hidden = true;
    }

    if (items.length === 0) {
        const vacio = document.createElement("div");
        vacio.className = "lista-vacia";

        const icono = document.createElement("div");
        icono.className = "lista-vacia__icono";
        icono.appendChild(crearIconoSvg("calendario"));

        const textoPrincipal = document.createElement("strong");
        textoPrincipal.textContent = diaSeleccionado
            ? "Sin actividades para este día"
            : "No hay actividades programadas";

        const textoSecundario = document.createElement("span");
        textoSecundario.textContent = "Tocá «+ Nueva actividad» para agendar una.";

        vacio.append(icono, textoPrincipal, textoSecundario);
        lista.appendChild(vacio);
        return;
    }

function estaActividadCerrada(a) {
    if (a.tipo === "cumple-joven" || a.tipo === "cumpleanos") return false;
    if (a.cerrada) return true;
    const fechaLimite = a.fechaLimite || a.fechaFin || a.fecha;
    if (!fechaLimite) return false;
    const horaLimite = a.horaLimite || a.horaFin || a.hora || "23:59:59";
    const limite = new Date(fechaLimite + "T" + horaLimite);
    return !Number.isNaN(limite.getTime()) && new Date() >= limite;
}

    items.forEach(function (a) {
        const info = INFO_TIPO[a.tipo] || { etiqueta: "Actividad", clase: "actividad--reunion", icono: "calendario" };
        // los cumpleaños de los jóvenes son solo informativos (no se presionan)
        const esCumple = a.tipo === "cumple-joven";
        const cerrada = estaActividadCerrada(a);
        const tarjeta = document.createElement(esCumple ? "div" : "button");
        if (!esCumple) tarjeta.type = "button";
        tarjeta.className = "actividad " + info.clase + (cerrada ? " actividad--cerrada" : "");

        // bloque de fecha a la izquierda
        const fechaBox = document.createElement("div");
        fechaBox.className = "actividad__fecha";
        fechaBox.setAttribute("aria-hidden", "true");
        const mesIndex = Number(a.fecha.slice(5, 7)) - 1;
        const diaNum = document.createElement("span");
        diaNum.className = "actividad__dia";
        diaNum.textContent = Number(a.fecha.slice(8));
        const mesCorto = document.createElement("span");
        mesCorto.className = "actividad__mes";
        mesCorto.textContent = (MESES[mesIndex] || MESES[mes]).slice(0, 3);
        fechaBox.append(diaNum, mesCorto);

        // cuerpo central con etiqueta, título y detalle
        const cuerpo = document.createElement("div");
        cuerpo.className = "actividad__cuerpo";

        const meta = document.createElement("div");
        meta.className = "actividad__meta";
        const etiqueta = document.createElement("span");
        etiqueta.className = "actividad__etiqueta";
        etiqueta.append(crearIconoSvg(info.icono), document.createTextNode(info.etiqueta));
        meta.appendChild(etiqueta);

        if (cerrada) {
            const badgeCerrada = document.createElement("span");
            badgeCerrada.className = "actividad__cerrada";
            badgeCerrada.textContent = "Actividad cerrada";
            meta.appendChild(badgeCerrada);
        }

        const titulo = document.createElement("strong");
        titulo.className = "actividad__titulo";
        titulo.textContent = esCumple ? a.titulo.replace(/^Cumpleaños:\s*/i, "") : a.titulo;

        const detalle = document.createElement("small");
        detalle.className = "actividad__detalle";
        let textoDetalle = a.detalle || "";

        // culto y vigilia: el título arriba y el tema abajo
        if ((a.tipo === "reunion" || a.tipo === "vigilia") && a.tema) {
            titulo.textContent = a.tipo === "reunion" ? "Culto de jóvenes" : "Vigilia";
            textoDetalle = "Tema: " + a.tema;
        } else if (esCumple) {
            textoDetalle = "Cumpleaños del mes";
        } else if (a.fechaFin && a.fechaFin !== a.fecha) {
            const diaFin = Number(a.fechaFin.slice(8));
            const mesFin = (MESES[Number(a.fechaFin.slice(5, 7)) - 1] || "").slice(0, 3).toLowerCase();
            const rango = "Hasta el " + diaFin + " " + mesFin;
            textoDetalle = textoDetalle ? rango + " · " + textoDetalle : rango;
        }

        detalle.textContent = textoDetalle;
        cuerpo.append(meta, titulo);
        if (textoDetalle) cuerpo.appendChild(detalle);

        tarjeta.append(fechaBox, cuerpo);

        if (!esCumple) {
            const flecha = document.createElement("span");
            flecha.className = "actividad__flecha";
            flecha.textContent = "\u203A";
            flecha.setAttribute("aria-hidden", "true");
            tarjeta.appendChild(flecha);
        }

        // si la tarjeta es de una rifa, solo admin o encargado de esa rifa pueden abrirla
        if (a.tipo === "rifa" && a.rifaId) {
            const puedeVenderRifa = rolActual === "admin" ||
                (Array.isArray(a.encargados) && uidActual && a.encargados.includes(uidActual));
            if (puedeVenderRifa) {
                tarjeta.addEventListener("click", function () {
                    location.href = "numeros.html?id=" + a.rifaId;
                });
            }
        }

        // si la tarjeta es de un plato único, admin o tesorera pueden abrir su detalle
        if (a.tipo === "plato" && a.platoId && (rolActual === "admin" || rolActual === "tesorera")) {
            tarjeta.addEventListener("click", function () {
                location.href = "detalle-plato.html?id=" + a.platoId;
            });
        }

        // al presionar una actividad, solo admin abre su asistencia
        if (["reunion", "culto-iglesia", "vigilia", "salida", "discipulado", "retiro", "otra"].includes(a.tipo) && rolActual === "admin") {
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
btnVerMes.addEventListener("click", function () {
    diaSeleccionado = null;
    dibujar();
});

document.getElementById("btn-nueva").addEventListener("click", function () {
    location.href = "nueva-actividad.html" + (diaSeleccionado ? "?fecha=" + diaSeleccionado : "");
});

dibujar();