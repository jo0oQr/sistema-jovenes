// ===== Pantalla crear usuario =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    doc,
    getDoc,
    setDoc,
    deleteDoc,
    collection,
    query,
    where,
    getDocs,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Lista oficial de personas permitidas para crear usuario
const JOVENES_PERMITIDOS = [
    { nombre: "Cristian", apellido: "Caro" },
    { nombre: "Cristian", apellido: "Becar" },
    { nombre: "Sofia", apellido: "Valenzuela" },
    { nombre: "Jason", apellido: "Castro" },
    { nombre: "Javiera", apellido: "Melgarejo" },
    { nombre: "Javiera", apellido: "Burgos" },
    { nombre: "Vanesa", apellido: "Figueroa" },
    { nombre: "Vicente", apellido: "Figueroa" },
    { nombre: "Maite", apellido: "Navarrete" },
    { nombre: "Helton", apellido: "Ceballos" },
    { nombre: "Esteban", apellido: "Caro" },
    { nombre: "Jeremy", apellido: "Silva" },
    { nombre: "Tomás", apellido: "Quirilao" },
    { nombre: "Antonia", apellido: "Gajardo" },
    { nombre: "Josefa", apellido: "Quirilao" },
    { nombre: "Emilia", apellido: "Salgado" },
    { nombre: "Daniel", apellido: "" },
    { nombre: "Benjamin", apellido: "Monsalve" },
];

const formUsuario = document.getElementById("form-usuario");
const inputNombre = document.getElementById("nombre");
const inputApellido = document.getElementById("apellido");
const inputFecha = document.getElementById("fecha-nacimiento");
const correoActual = document.getElementById("correo-actual");
const mensajeUsuario = document.getElementById("mensaje-usuario");
const btnGuardar = document.getElementById("btn-guardar");

let usuarioActual = null;
let listaPermitidos = [...JOVENES_PERMITIDOS];

// Carga nombres adicionales agregados desde jovenes.html en Firestore
async function cargarPermitidosExtra() {
    try {
        const [snapPermitidos, snapUsuarios] = await Promise.all([
            getDocs(collection(db, "jovenes_permitidos")),
            getDocs(collection(db, "usuarios"))
        ]);

        const combinados = [...JOVENES_PERMITIDOS];
        const agregarSiNoExiste = (nombre, apellido) => {
            if (!nombre) return;
            const nNorm = normalizarTexto(nombre);
            const aNorm = normalizarTexto(apellido || "");
            const yaExiste = combinados.some(p =>
                normalizarTexto(p.nombre) === nNorm &&
                normalizarTexto(p.apellido) === aNorm
            );
            if (!yaExiste) {
                combinados.push({ nombre: nombre.trim(), apellido: (apellido || "").trim() });
            }
        };

        snapPermitidos.forEach(d => {
            const data = d.data();
            agregarSiNoExiste(data.nombre, data.apellido);
        });
        snapUsuarios.forEach(d => {
            const data = d.data();
            agregarSiNoExiste(data.nombre, data.apellido);
        });

        listaPermitidos = combinados;
    } catch (error) {
        console.error("Error al cargar lista de permitidos:", error);
    }
}

// Quita espacios extra, pasa a minúsculas y elimina tildes para comparar sin importar mayúsculas/minúsculas
function normalizarTexto(texto) {
    return texto
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

// Busca la coincidencia exacta en la lista permitida y devuelve el formato oficial
function buscarPersonaPermitida(nombreIngresado, apellidoIngresado) {
    const nombreNorm = normalizarTexto(nombreIngresado);
    const apellidoNorm = normalizarTexto(apellidoIngresado);

    return listaPermitidos.find((persona) => {
        return (
            normalizarTexto(persona.nombre) === nombreNorm &&
            normalizarTexto(persona.apellido) === apellidoNorm
        );
    }) || null;
}

function mostrarMensaje(texto, esError = false) {
    mensajeUsuario.textContent = texto;
    mensajeUsuario.classList.toggle("usuario-mensaje--error", esError);
}

// Verifica sesión y si este correo ya tiene un usuario registrado (1 usuario por correo)
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }

    usuarioActual = user;
    correoActual.textContent = "Correo vinculado: " + user.email;

    try {
        const refUsuario = doc(db, "usuarios", user.uid);
        const snapUsuario = await getDoc(refUsuario);

        if (snapUsuario.exists()) {
            window.location.href = "./calendario.html";
            return;
        }

        const consultaCorreo = query(
            collection(db, "usuarios"),
            where("correo", "==", user.email)
        );
        const snapCorreo = await getDocs(consultaCorreo);

        if (!snapCorreo.empty) {
            mostrarMensaje("Este correo ya tiene un usuario registrado.", true);
            btnGuardar.disabled = true;
            return;
        }

        await cargarPermitidosExtra();
    } catch (error) {
        console.error("Error al verificar usuario:", error);
    }
});

formUsuario.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarMensaje("");

    if (!usuarioActual) {
        window.location.href = "../index.html";
        return;
    }

    const personaValida = buscarPersonaPermitida(inputNombre.value, inputApellido.value);
    if (!personaValida) {
        mostrarMensaje("El nombre o apellido no está en la lista autorizada.", true);
        return;
    }

    const fechaNacimiento = inputFecha.value;
    if (!fechaNacimiento) {
        mostrarMensaje("Ingresa tu fecha de nacimiento.", true);
        return;
    }

    btnGuardar.disabled = true;
    mostrarMensaje("Guardando usuario...");

    try {
        const refUsuario = doc(db, "usuarios", usuarioActual.uid);
        const snapUsuario = await getDoc(refUsuario);

        if (snapUsuario.exists()) {
            mostrarMensaje("Este correo ya tiene un usuario registrado.", true);
            return;
        }

        await setDoc(refUsuario, {
            uid: usuarioActual.uid,
            correo: usuarioActual.email,
            nombre: personaValida.nombre,
            apellido: personaValida.apellido,
            fechaNacimiento: fechaNacimiento,
            rol: "joven",
            creadoEn: serverTimestamp()
        });

        // Si había un registro previo creado desde jovenes.html sin uid, lo reemplaza para no duplicar
        const snapUsuarios = await getDocs(collection(db, "usuarios"));
        for (const docSnap of snapUsuarios.docs) {
            const data = docSnap.data();
            if (
                docSnap.id !== usuarioActual.uid &&
                !data.uid &&
                normalizarTexto(data.nombre || "") === normalizarTexto(personaValida.nombre) &&
                normalizarTexto(data.apellido || "") === normalizarTexto(personaValida.apellido)
            ) {
                await deleteDoc(doc(db, "usuarios", docSnap.id));
            }
        }

        window.location.href = "./calendario.html";
    } catch (error) {
        console.error("Error al guardar usuario:", error);
        mostrarMensaje("No se pudo guardar el usuario. Intenta nuevamente.", true);
        btnGuardar.disabled = false;
    }
});
