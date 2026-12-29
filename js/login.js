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

// Fuerza que siempre muestre el selector de cuentas de Google
provider.setCustomParameters({ prompt: "select_account" });

// Si ya hay una sesión guardada al abrir la app, redirige automáticamente
onAuthStateChanged(auth, async (user) => {
    if (!user) return;

    try {
        const snapUsuario = await getDoc(doc(db, "usuarios", user.uid));
        if (snapUsuario.exists()) {
            window.location.replace("./html/calendario.html");
        } else {
            window.location.replace("./html/crear-usuario.html");
        }
    } catch (error) {
        console.error("Error al verificar sesión guardada:", error);
    }
});

btnGoogle.addEventListener("click", async () => {
    try {
        await setPersistence(auth, browserLocalPersistence);
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        console.log("Sesión iniciada:", user.email);

        // Redirigir siempre a crear-usuario.html antes de pasar al calendario
        window.location.href = "./html/crear-usuario.html";
    } catch (error) {
        console.error("Error al iniciar sesión:", error.code, error.message);
    }
});