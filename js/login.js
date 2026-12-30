// js/login.js
import { auth, db } from "./firebase.js";
import {
    GoogleAuthProvider,
    signInWithPopup,
    onAuthStateChanged,
    setPersistence,
    browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const btnGoogle = document.getElementById("btn-google");
const provider = new GoogleAuthProvider();
let redirigiendo = false;

// Fuerza que siempre muestre el selector de cuentas de Google
provider.setCustomParameters({ prompt: "select_account" });

async function redirigirSegunUsuario(user) {
    if (redirigiendo) return;
    redirigiendo = true;
    document.body.classList.add("verificando");

    try {
        const snapUsuario = await getDoc(doc(db, "usuarios", user.uid));
        if (snapUsuario.exists()) {
            window.location.replace("./html/calendario.html");
        } else {
            window.location.replace("./html/crear-usuario.html");
        }
    } catch (error) {
        console.error("Error al verificar usuario:", error);
        redirigiendo = false;
        document.body.classList.remove("verificando");
    }
}

// Si ya hay una sesión guardada al abrir la app, mantiene solo el logo animado y redirige
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        sessionStorage.removeItem("sj_rol_actual");
        document.body.classList.remove("verificando");
        return;
    }

    await redirigirSegunUsuario(user);
});

btnGoogle.addEventListener("click", async () => {
    try {
        await setPersistence(auth, browserLocalPersistence);
        const result = await signInWithPopup(auth, provider);
        await redirigirSegunUsuario(result.user);
    } catch (error) {
        console.error("Error al iniciar sesión:", error.code, error.message);
        redirigiendo = false;
        document.body.classList.remove("verificando");
    }
});
