// ===== Nuevo plato único (conectado a Firestore) =====
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    doc,
    getDocs,
    addDoc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const VALOR_OTRA = "__otra__";

const OPCIONES_BASE = {
    proteina: ["Pollo", "Pescado", "Carne"],
    acompanamiento: ["Papas mayo", "Ensalada rusa", "Arroz primavera", "Arroz"],
    ensalada: ["Lechuga", "Tomate", "Pepino", "Betarraga", "Repollo", "Coliflor", "Brócoli"]
};

const camposDropdown = [
    { categoria: "proteina", select: document.getElementById("proteina"), inputNuevo: document.getElementById("proteina-nueva"), requerido: true },
    { categoria: "acompanamiento", select: document.getElementById("acompanamiento"), inputNuevo: document.getElementById("acompanamiento-nuevo"), requerido: true },
    { categoria: "ensalada", select: document.getElementById("ensalada"), inputNuevo: document.getElementById("ensalada-nueva"), requerido: true },
    { categoria: "ensalada", clave: "ensalada2", select: document.getElementById("ensalada-2"), inputNuevo: document.getElementById("ensalada-2-nueva"), requerido: false }
];

const formPlato = document.getElementById("form-plato");
const btnGuardar = document.getElementById("btn-guardar");
const btnAgregarEnsalada = document.getElementById("btn-agregar-ensalada");
const btnQuitarEnsalada = document.getElementById("btn-quitar-ensalada");
const contenedorEnsalada2 = document.getElementById("contenedor-ensalada-2");
const selectEnsalada2 = document.getElementById("ensalada-2");
const inputEnsalada2Nueva = document.getElementById("ensalada-2-nueva");

function claveOpcion(categoria, nombre) {
    return categoria + "_" + nombre
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "_");
}

function llenarSelect(campo, opcionesExtra) {
    const select = campo.select;
    const base = OPCIONES_BASE[campo.categoria];
    const todas = [...base];

    opcionesExtra.forEach(op => {
        const existe = todas.some(item => item.toLowerCase() === op.toLowerCase());
        if (!existe) todas.push(op);
    });

    select.replaceChildren();
    select.add(new Option("Selecciona una opción...", ""));
    todas.forEach(op => select.add(new Option(op, op)));
    select.add(new Option("+ Crear nueva opción", VALOR_OTRA));
}

async function cargarOpciones() {
    const extras = { proteina: [], acompanamiento: [], ensalada: [] };

    try {
        const snapshot = await getDocs(collection(db, "opciones_platos"));
        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            if (extras[data.categoria] && data.nombre) {
                extras[data.categoria].push(data.nombre);
            }
        });
    } catch (error) {
        console.error("Error al cargar opciones personalizadas:", error);
    }

    camposDropdown.forEach(campo => llenarSelect(campo, extras[campo.categoria]));
}

// Muestra u oculta el input de texto cuando elige "+ Crear nueva opción"
camposDropdown.forEach(campo => {
    campo.select.addEventListener("change", function () {
        const esNueva = campo.select.value === VALOR_OTRA;
        campo.inputNuevo.hidden = !esNueva;
        campo.inputNuevo.required = esNueva;
        if (esNueva) {
            campo.inputNuevo.focus();
        } else {
            campo.inputNuevo.value = "";
        }
    });
});

// Agregar o quitar la segunda ensalada
btnAgregarEnsalada.addEventListener("click", function () {
    contenedorEnsalada2.hidden = false;
    selectEnsalada2.required = true;
    btnAgregarEnsalada.hidden = true;
});

btnQuitarEnsalada.addEventListener("click", function () {
    contenedorEnsalada2.hidden = true;
    selectEnsalada2.required = false;
    selectEnsalada2.value = "";
    inputEnsalada2Nueva.hidden = true;
    inputEnsalada2Nueva.required = false;
    inputEnsalada2Nueva.value = "";
    btnAgregarEnsalada.hidden = false;
});

formPlato.addEventListener("submit", async function (e) {
    e.preventDefault();

    const fecha = document.getElementById("fecha-plato").value;
    const ventaInicio = document.getElementById("venta-inicio").value;
    const ventaFin = document.getElementById("venta-fin").value;
    const horaInicio = document.getElementById("hora-inicio").value;
    const horaTermino = document.getElementById("hora-termino").value;
    const precio = Number(document.getElementById("precio").value);
    const cantidad = Number(document.getElementById("cantidad").value);

    if (ventaFin < ventaInicio || fecha < ventaFin) {
        alert("Revisa las fechas: inicio de venta, fin de venta y luego la fecha del plato.");
        return;
    }

    const valores = {};
    const nuevasOpciones = [];

    for (const campo of camposDropdown) {
        const clave = campo.clave || campo.categoria;
        if (clave === "ensalada2" && contenedorEnsalada2.hidden) continue;

        if (campo.select.value === VALOR_OTRA) {
            const texto = campo.inputNuevo.value.trim();
            if (!texto) {
                alert("Escribe el nombre de la nueva opción.");
                campo.inputNuevo.focus();
                return;
            }
            valores[clave] = texto;
            nuevasOpciones.push({ categoria: campo.categoria, nombre: texto });
        } else {
            valores[clave] = campo.select.value;
        }
    }

    const ensaladas = valores.ensalada2
        ? [valores.ensalada, valores.ensalada2]
        : [valores.ensalada];

    const detalleMenu = valores.proteina + " con " + valores.acompanamiento + ", " + ensaladas.join(" y ");
    const nombrePersonalizado = document.getElementById("nombre-plato").value.trim();
    const nombrePlato = nombrePersonalizado || detalleMenu;
    btnGuardar.disabled = true;

    try {
        await Promise.all(nuevasOpciones.map(op =>
            setDoc(doc(db, "opciones_platos", claveOpcion(op.categoria, op.nombre)), {
                categoria: op.categoria,
                nombre: op.nombre
            })
        ));

        await addDoc(collection(db, "platos"), {
            fecha: fecha,
            ventaInicio: ventaInicio,
            ventaFin: ventaFin,
            horaInicio: horaInicio,
            horaTermino: horaTermino,
            proteina: valores.proteina,
            acompanamiento: valores.acompanamiento,
            ensalada: valores.ensalada,
            ensaladas: ensaladas,
            detalleMenu: detalleMenu,
            nombre: nombrePlato,
            precio: precio,
            cantidad: cantidad,
            vendidos: 0,
            pedidos: [],
            creadoEn: serverTimestamp()
        });

        location.href = "platos.html";
    } catch (error) {
        console.error("Error al guardar plato único:", error);
        alert("No se pudo guardar el plato único.");
        btnGuardar.disabled = false;
    }
});

onAuthStateChanged(auth, function (user) {
    if (!user) {
        window.location.href = "../index.html";
        return;
    }
    cargarOpciones();
});
