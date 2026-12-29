// js/login.js
import { auth } from "./firebase.js";
import {
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const btnGoogle = document.getElementById("btn-google");
const provider = new GoogleAuthProvider();

// Fuerza que siempre muestre el selector de cuentas de Google
provider.setCustomParameters({ prompt: "select_account" });

btnGoogle.addEventListener("click", async () => {
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        console.log("Sesión iniciada:", user.email);

        // Redirigir siempre a crear-usuario.html antes de pasar al calendario
        window.location.href = "./html/crear-usuario.html";
    } catch (error) {
        console.error("Error al iniciar sesión:", error.code, error.message);
    }
});