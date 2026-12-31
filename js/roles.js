// ===== Roles y permisos por usuario =====
import { db } from "./firebase.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const CORREOS_ADMIN = [
    "cristian.crcg1@gmail.com",
    "kriistian.kira@gmail.com",
    "josefa.ayline20@gmail.com",
    "benjaminign01@gmail.com",

];

const CORREOS_TESORERA = [
    "sofiavalenzuelasil1@gmail.com",


];

export function resolverRol(user, datosUsuario) {
    const correo = (user && user.email ? user.email : "").trim().toLowerCase();
    if (CORREOS_ADMIN.includes(correo) || (datosUsuario && datosUsuario.rol === "admin")) {
        return "admin";
    }
    if (CORREOS_TESORERA.includes(correo) || (datosUsuario && datosUsuario.rol === "tesorera")) {
        return "tesorera";
    }
    return "joven";
}

export async function cargarRolUsuario(user) {
    if (!user) return "joven";

    // Si el correo ya define el rol, evita esperar una lectura extra en Firestore
    const correo = (user.email || "").trim().toLowerCase();
    if (CORREOS_ADMIN.includes(correo)) return "admin";
    if (CORREOS_TESORERA.includes(correo)) return "tesorera";

    try {
        const uidCache = sessionStorage.getItem("sj_rol_uid");
        const rolCache = sessionStorage.getItem("sj_rol_actual");
        if (uidCache === user.uid && rolCache) {
            return rolCache;
        }
    } catch (e) {
        // ignora si sessionStorage no está disponible
    }

    try {
        const snap = await getDoc(doc(db, "usuarios", user.uid));
        const datos = snap.exists() ? snap.data() : null;
        const rol = resolverRol(user, datos);
        try {
            sessionStorage.setItem("sj_rol_uid", user.uid);
            sessionStorage.setItem("sj_rol_actual", rol);
        } catch (e) { }
        return rol;
    } catch (error) {
        console.error("Error al obtener rol:", error);
        return resolverRol(user, null);
    }
}

export function leerCache(clave) {
    try {
        const raw = localStorage.getItem(clave);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

export function guardarCache(clave, datos) {
    try {
        localStorage.setItem(clave, JSON.stringify(datos));
    } catch (e) {
        // ignora si no hay cuota disponible
    }
}

export function aplicarPermisosNavbar(rol) {
    try {
        sessionStorage.setItem("sj_rol_actual", rol);
    } catch (e) {
        // ignora si sessionStorage no está disponible
    }

    const nav = document.getElementById("nav-inferior");
    if (!nav) return;

    if (rol === "joven") {
        nav.style.display = "none";
        return;
    }

    nav.style.display = "";

    nav.querySelectorAll("a").forEach(function (enlace) {
        if (rol === "tesorera") {
            const href = enlace.getAttribute("href") || "";
            const permitido = href.includes("calendario.html") || href.includes("ventas.html") || href.includes("tesoreria.html");
            enlace.style.display = permitido ? "" : "none";
        } else {
            enlace.style.display = "";
        }
    });

    if (window.reposicionarNavDot) {
        window.reposicionarNavDot();
    }
}
