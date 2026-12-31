// CONEXIÓN CON FIREBASE
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    initializeFirestore,
    getFirestore,
    persistentLocalCache,
    persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// DATOS DE TU PROYECTO
const firebaseConfig = {
    apiKey: "AIzaSyAjdDo93xEtZWB2gQGwbmc2Y9_vOJrnDTk",
    authDomain: "asistencia-jovenes-e0923.firebaseapp.com",
    projectId: "asistencia-jovenes-e0923",
    storageBucket: "asistencia-jovenes-e0923.firebasestorage.app",
    messagingSenderId: "1054764654442",
    appId: "1:1054764654442:web:2c6d4633d629c5e4088f13"
};

// INICIAR FIREBASE CON CACHÉ PERSISTENTE LOCAL
const app = initializeApp(firebaseConfig);
let firestoreDb;
try {
    firestoreDb = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
} catch (e) {
    firestoreDb = getFirestore(app);
}

export const db = firestoreDb;
export const auth = getAuth(app);
