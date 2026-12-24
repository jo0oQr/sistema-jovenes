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
