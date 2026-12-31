// ===== Jóvenes (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    getDocs,
    addDoc,
    setDoc,
    doc,
    updateDoc,
    deleteDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { cargarRolUsuario, aplicarPermisosNavbar, leerCache, guardarCache } from "./roles.js";

const CLAVE_CACHE_JOVENES = "sj_cache_jovenes";
const cacheJovenes = leerCache(CLAVE_CACHE_JOVENES);
let jovenes = Array.isArray(cacheJovenes) ? cacheJovenes : [];

const MESES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic"];

const inputBuscar = document.getElementById("buscar-joven");
const lista = document.getElementById("lista-jovenes");
const btnNuevo = document.getElementById("btn-nuevo-joven");
const form = document.getElementById("form-joven");
const tituloForm = document.getElementById("titulo-form");
const btnCancelar = document.getElementById("btn-cancelar");
let idEditando = null; // null = joven nuevo

function clavePermitido(nombre, apellido) {
    return (nombre + "_" + apellido)
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "_");
}

function formatearFecha(fechaTexto) {
    if (!fechaTexto) return "";
    const partes = fechaTexto.split("-");
    const mes = MESES_CORTO[Number(partes[1]) - 1] || "";
    return Number(partes[2]) + " " + mes + " " + partes[0];
}

// Carga todos los jóvenes registrados en la colección "usuarios" de Firestore
async function cargarJovenes() {
    if (jovenes.length === 0) {
        lista.replaceChildren();
        const cargando = document.createElement("div");
        cargando.className = "cargando";
        cargando.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando jóvenes...</span>';
        lista.appendChild(cargando);
    }

    try {
        const snapshot = await getDocs(collection(db, "usuarios"));
        jovenes = snapshot.docs
            .map(function (docSnap) {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    uid: data.uid || "",
                    nombre: data.nombre || "",
                    apellido: data.apellido || "",
                    nacimiento: data.fechaNacimiento || data.nacimiento || "",
                    correo: data.correo || ""
                };
            })
            .filter(j => Boolean(j.uid || j.correo));

        jovenes.sort(function (a, b) {
            return nombreCompleto(a).localeCompare(nombreCompleto(b), "es");
        });

        // Sincroniza caché local para otras pantallas y carga instantánea
        guardarJovenes(jovenes);
        guardarCache(CLAVE_CACHE_JOVENES, jovenes);
        dibujarLista();
    } catch (error) {
        console.error("Error al cargar jóvenes desde Firestore:", error);
        lista.replaceChildren();
        const err = document.createElement("p");
        err.className = "lista-vacia";
        err.textContent = "No se pudieron cargar los jóvenes.";
        lista.appendChild(err);
    }
}

// Abre el formulario vacío (nuevo) o con los datos del joven (editar)
function abrirFormulario(joven) {
    form.reset();
    idEditando = joven ? joven.id : null;
    tituloForm.textContent = joven ? "Editar joven" : "Nuevo joven";
    if (joven) {
        form.elements.nombre.value = joven.nombre;
        form.elements.apellido.value = joven.apellido;
    }
    form.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function cerrarFormulario() {
    form.hidden = true;
    idEditando = null;
}

function dibujarLista() {
    lista.replaceChildren();
    const filtro = inputBuscar.value.trim().toLowerCase();

    const filtrados = jovenes.filter(function (j) {
        return nombreCompleto(j).toLowerCase().includes(filtro);
    });

    if (filtrados.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "lista-vacia";
        vacio.textContent = "No se encontraron jóvenes.";
        lista.appendChild(vacio);
        return;
    }

    filtrados.forEach(function (joven) {
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta joven";

        const info = document.createElement("div");
        info.className = "joven__info";

        const nombre = document.createElement("strong");
        nombre.textContent = nombreCompleto(joven);

        const nacimiento = document.createElement("small");
        nacimiento.textContent = "Nacimiento: " + (joven.nacimiento ? formatearFecha(joven.nacimiento) : "Por registrar");

        info.append(nombre, nacimiento);

        const acciones = document.createElement("div");
        acciones.className = "joven__acciones";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn-accion";
        btnEditar.textContent = "Editar";
        btnEditar.addEventListener("click", function () {
            abrirFormulario(joven);
        });

        const btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.className = "btn-accion btn-accion--eliminar";
        btnEliminar.textContent = "Eliminar";
        btnEliminar.addEventListener("click", async function () {
            if (!confirm("¿Eliminar a " + nombreCompleto(joven) + "?")) return;
            try {
                await deleteDoc(doc(db, "usuarios", joven.id));
                if (idEditando === joven.id) cerrarFormulario();
                await cargarJovenes();
            } catch (error) {
                console.error("Error al eliminar joven:", error);
                alert("No se pudo eliminar el joven.");
            }
        });

        acciones.append(btnEditar, btnEliminar);
        tarjeta.append(info, acciones);
        lista.appendChild(tarjeta);
    });
}

inputBuscar.addEventListener("input", dibujarLista);

btnNuevo.addEventListener("click", function () {
    abrirFormulario(null);
});

btnCancelar.addEventListener("click", cerrarFormulario);

form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const nombre = form.elements.nombre.value.trim();
    const apellido = form.elements.apellido.value.trim();

    if (!nombre) return;

    try {
        if (idEditando !== null) {
            await updateDoc(doc(db, "usuarios", idEditando), {
                nombre: nombre,
                apellido: apellido
            });
        }

        // Prepara el nombre en jovenes_permitidos para que pueda registrarse desde el index
        await setDoc(doc(db, "jovenes_permitidos", clavePermitido(nombre, apellido)), {
            nombre: nombre,
            apellido: apellido
        });
        cerrarFormulario();
        if (idEditando === null) {
            alert("Nombre agregado a jóvenes permitidos. Aparecerá en la lista cuando se registre con su correo.");
        }
        await cargarJovenes();
    } catch (error) {
        console.error("Error al guardar joven:", error);
        alert("No se pudo guardar el joven.");
    }
});

if (jovenes.length > 0) {
    dibujarLista();
}

// Verifica sesión activa antes de cargar la lista
onAuthStateChanged(auth, async function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    const rol = await cargarRolUsuario(user);
    if (rol !== "admin") {
        window.location.replace("./calendario.html");
        return;
    }
    aplicarPermisosNavbar(rol);
    cargarJovenes();
});
