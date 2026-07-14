// 1. IMPORTACIONES: La conexión a los servidores de Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";


// 2. CONFIGURACIÓN: Tus llaves únicas de MendoCita
const firebaseConfig = {
  apiKey: "AIzaSyBDJVNVGiuSG0v6gYFXAAzaetmf3-7-li4",
  authDomain: "mendocita.firebaseapp.com",
  projectId: "mendocita",
  storageBucket: "mendocita.firebasestorage.app",
  messagingSenderId: "1037606623474",
  appId: "1:1037606623474:web:fa5f954a11211beb15586b",
  measurementId: "G-ED869LB2HQ"
};

// 3. INICIALIZACIÓN: Activamos los servicios
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 4. LÓGICA DE BOTONES: Lo que hace que cambien las pantallas
const loginContainer = document.getElementById('login-container');
const registerContainer = document.getElementById('register-container');

const goToRegister = document.getElementById('go-to-register');
const goToLogin = document.getElementById('go-to-login');

// Mostrar Registro y ocultar Login
goToRegister.addEventListener('click', () => {
    loginContainer.classList.add('hidden');
    registerContainer.classList.remove('hidden');
});

// Mostrar Login y ocultar Registro
goToLogin.addEventListener('click', () => {
    registerContainer.classList.add('hidden');
    loginContainer.classList.remove('hidden');
});
// ==========================================
// 5. REGISTRO DE NUEVOS USUARIOS
// ==========================================

const btnRegister = document.getElementById('btn-register');

btnRegister.addEventListener('click', async () => {
    // Tomamos los valores que escribió el usuario en las cajitas de texto
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;

    // Validación rápida: que no dejen campos vacíos
    if (!name || !email || !password) {
        alert("Por favor, completá todos los campos para registrarte.");
        return;
    }

    // Validación rápida: contraseña de mínimo 6 caracteres (requisito de Firebase)
    if (password.length < 6) {
        alert("La contraseña debe tener al menos 6 caracteres.");
        return;
    }

    try {
        // 1. Creamos el usuario en Firebase Authentication
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // 2. Guardamos sus datos adicionales (como su nombre) en la base de datos Firestore
        await setDoc(doc(db, "usuarios", user.uid), {
            nombre: name,
            email: email,
            creadoEn: new Date()
        });

        alert(`¡Cuenta creada con éxito! Bienvenido a MendoCita, ${name} 🍷✨`);
        
        // Limpiamos los campos del formulario
        document.getElementById('register-name').value = "";
        document.getElementById('register-email').value = "";
        document.getElementById('register-password').value = "";

        // Lo mandamos automáticamente a la pantalla de Login para que entre
        registerContainer.classList.add('hidden');
        loginContainer.classList.remove('hidden');


    } catch (error) {
        console.error("Error al registrar:", error);
        // Esto nos va a decir la verdad absoluta de lo que está fallando:
        alert("Error de Firebase: " + error.code + " -> " + error.message);
    }
});
// ==========================================
// 6. INICIO DE SESIÓN (LOGIN)
// ==========================================

// Cambiamos esta línea para que busque directamente por el ID de tu botón
const btnLogin = document.getElementById('btn-login'); 

btnLogin.addEventListener('click', async () => {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
        alert("Por favor, ingresá tu correo y contraseña.");
        return;
    }

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 1. Buscamos los datos del usuario en Firestore
            const userDocRef = doc(db, "usuarios", user.uid);
            const userDocSnap = await getDoc(userDocRef);

            let nombreUsuario = "Usuario"; // Nombre por defecto si algo falla

            if (userDocSnap.exists()) {
                // 2. Extraemos el nombre que guardamos en el registro
                nombreUsuario = userDocSnap.data().nombre;
            }

            alert(`¡Bienvenido de vuelta a MendoCita! 🍷✨`);
            console.log("Usuario logueado con éxito:", user.uid);

            // 3. ¡Hacemos la magia! Cambiamos de pantalla con su nombre real
                      mostrarPantallaPrincipal(nombreUsuario);
        } 
        catch (error) {
            console.error("Error al iniciar sesión:", error);

            if (error.code === 'auth/invalid-credential' || 
                error.code === 'auth/user-not-found' || 
                error.code === 'auth/wrong-password') {
                alert("El correo o la contraseña son incorrectos. Verificalos e intentá de nuevo.");
            } else {
                alert("Error al iniciar sesión: " + error.message);
            }
        }
});
// ==========================================
// FUNCIÓN PARA MOSTRAR LA PANTALLA PRINCIPAL
// ==========================================
function mostrarPantallaPrincipal(nombreUsuario) {
    // 1. Buscamos los contenedores en el HTML
    const loginContainer = document.getElementById("login-container");
    const registerContainer = document.getElementById("register-container");
    const homeContainer = document.getElementById("home-container");
    const userDisplayName = document.getElementById("user-display-name");

    // // 2. Ocultamos las pantallas de login y registro usando style.display
    if (loginContainer) loginContainer.style.display = "none";
    if (registerContainer) registerContainer.style.display = "none";

    // // 3. Mostramos la pantalla principal y ponemos el nombre del usuario
    if (homeContainer) {
        homeContainer.classList.remove("hidden");
    }

    if (userDisplayName) {
        userDisplayName.textContent = nombreUsuario;
    }
}
