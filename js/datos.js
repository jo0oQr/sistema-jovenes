// ===== Datos compartidos (persistencia local hasta conectar Firebase) =====

const CLAVE_JOVENES = "sj_jovenes";
const CLAVE_ACTIVIDADES = "sj_actividades";

const JOVENES_INICIALES = [
    { id: 1, nombre: "Lucas Gómez", nacimiento: "2004-05-14" },
    { id: 2, nombre: "Sofía Díaz", nacimiento: "2005-08-22" },
    { id: 3, nombre: "Camila Rojas", nacimiento: "2003-11-03" },
    { id: 4, nombre: "Tomás Herrera", nacimiento: "2006-02-19" },
    { id: 5, nombre: "Valentina Soto", nacimiento: "2004-09-30" },
    { id: 6, nombre: "Matías Pérez", nacimiento: "2005-01-12" }
];

function nombreCompleto(joven) {
    return (joven.nombre + " " + (joven.apellido || "")).trim();
}

function separarApellido(joven) {
    if (joven.apellido !== undefined) return joven;
    const partes = joven.nombre.trim().split(" ");
    return {
        ...joven,
        nombre: partes.shift(),
        apellido: partes.join(" ")
    };
}   

function obtenerJovenes() {
    const guardado = localStorage.getItem(CLAVE_JOVENES);
    if (guardado === null) {
        localStorage.setItem(CLAVE_JOVENES, JSON.stringify(JOVENES_INICIALES));
        return JOVENES_INICIALES.map(separarApellido);
    }
    try {
        return JSON.parse(guardado).map(separarApellido);
    } catch (e) {
        return [];
    }
}

function guardarJovenes(lista) {
    localStorage.setItem(CLAVE_JOVENES, JSON.stringify(lista));
}

function obtenerActividades() {
    const guardado = localStorage.getItem(CLAVE_ACTIVIDADES);
    if (guardado === null) return [];
    try {
        return JSON.parse(guardado);
    } catch (e) {
        return [];
    }
}

function agregarActividad(actividad) {
    const lista = obtenerActividades();
    lista.push(actividad);
    localStorage.setItem(CLAVE_ACTIVIDADES, JSON.stringify(lista));
}

// guarda la asistencia dentro de su actividad
function guardarAsistencia(id, asistencia) {
    const lista = obtenerActividades().map(a => a.id === id ? { ...a, asistencia: asistencia } : a);
    localStorage.setItem(CLAVE_ACTIVIDADES, JSON.stringify(lista));
}

function borrarActividad(id) {
    const lista = obtenerActividades().filter(a => a.id !== id);
    localStorage.setItem(CLAVE_ACTIVIDADES, JSON.stringify(lista));
}

function guardarNoInscritos(id, nombres) {
    const lista = obtenerActividades().map(a => a.id === id ? { ...a, noInscritos: nombres } : a);
    localStorage.setItem(CLAVE_ACTIVIDADES, JSON.stringify(lista));
}

// ===== Rifas =====
const CLAVE_RIFAS = "sj_rifas";

function obtenerRifas() {
    return JSON.parse(localStorage.getItem(CLAVE_RIFAS)) || [];
}

function agregarRifa(rifa) {
    const lista = obtenerRifas();
    lista.push(rifa);
    localStorage.setItem(CLAVE_RIFAS, JSON.stringify(lista));
}

// cambia "2027-01-15" a "15-01-2027"
function fechaCorta(fecha) {
    return fecha.split("-").reverse().join("-");
}

// guarda una rifa (nueva o editada) y sus marcas del calendario
function guardarRifa(rifa) {
    const rifas = obtenerRifas();
    const posicion = rifas.findIndex(r => r.id === rifa.id);
    if (posicion === -1) rifas.push(rifa);
    else rifas[posicion] = rifa;
    localStorage.setItem(CLAVE_RIFAS, JSON.stringify(rifas));

    const premio = (rifa.premio || "").trim();
    const nombre = premio
        ? (/^rifa\b/i.test(premio) ? premio : "Rifa " + premio)
        : "Rifa " + fechaCorta(rifa.fecha);
    // saca las marcas anteriores para no repetirlas
    const actividades = obtenerActividades()
        .filter(a => a.id !== rifa.id + 1 && a.id !== rifa.id + 2);
    actividades.push(
        { id: rifa.id + 1, tipo: "rifa", fecha: rifa.ventaInicio,
          titulo: nombre, detalle: "Inicio: " + fechaCorta(rifa.ventaInicio) + " · Hasta: " + fechaCorta(rifa.ventaFin) }
    );
    localStorage.setItem(CLAVE_ACTIVIDADES, JSON.stringify(actividades));
}

// borra una rifa y sus dos marcas del calendario
function borrarRifa(id) {
    const rifas = obtenerRifas().filter(r => r.id !== id);
    localStorage.setItem(CLAVE_RIFAS, JSON.stringify(rifas));

    const actividades = obtenerActividades()
        .filter(a => a.id !== id + 1 && a.id !== id + 2);
    localStorage.setItem(CLAVE_ACTIVIDADES, JSON.stringify(actividades));
}

// indica si una rifa está cerrada (manualmente o por fecha de fin)
function estaRifaCerrada(rifa) {
    return Boolean(rifa.cerrada) || estaRifaVencida(rifa);
}

// indica si ya pasó el fin de venta (fecha y hora local)
function estaRifaVencida(rifa) {
    const fechaLimite = rifa.ventaFin || rifa.fecha;
    if (!fechaLimite) return false;
    const limite = new Date(fechaLimite + "T" + (rifa.horaTermino || "23:59:59"));
    return new Date() >= limite;
}

// cierra o reabre una rifa manualmente
function cambiarEstadoRifa(id, cerrada) {
    const rifas = obtenerRifas().map(function (r) {
        if (r.id !== id) return r;
        return { ...r, cerrada: Boolean(cerrada) };
    });
    localStorage.setItem(CLAVE_RIFAS, JSON.stringify(rifas));
}
