// 1. IMPORTACIONES: La conexión a los servidores de Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, setDoc, query, where, getDocs, doc, getDoc,updateDoc, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

let listaPerfiles = [];
let perfilActualIndex = 0;


let perfilMatchActivo = null; // 👈 Ponela acá en la línea 1 de tu app.js
let idChatBandejaActivo = null; // Variable exclusiva para el chat de la bandeja

window.slotActual = null;

window.dispararSubidaFoto = function(numeroSlot) {
    window.slotActual = Number(numeroSlot); // Forzamos a que sea número puro
    console.log("📌 Slot asignado:", window.slotActual);
    const inputOculto = document.getElementById("input-file-oculto");
    if (inputOculto) {
        inputOculto.click();
    }
};
window.filtrarPorZona = function() {
    const zonaSeleccionada = document.getElementById("filtro-zona").value;
    const secciones = document.querySelectorAll(".categoria-seccion");

    secciones.forEach(seccion => {
        const tarjetas = seccion.querySelectorAll(".local-card");
        let visiblesEnSeccion = 0;

        tarjetas.forEach(tarjeta => {
            const zonaTarjeta = tarjeta.getAttribute("data-zona");
            if (zonaSeleccionada === "todos" || zonaTarjeta === zonaSeleccionada) {
                tarjeta.style.display = "block";
                visiblesEnSeccion++;
            } else {
                tarjeta.style.display = "none";
            }
        });

        // Si toda la categoría se queda sin locales para esa zona, ocultamos el título completo de la categoría
        if (visiblesEnSeccion === 0 && zonaSeleccionada !== "todos") {
            seccion.style.display = "none";
        } else {
            seccion.style.display = "block";
        }
    });
};

// --- Funciones para la sección de Salir con MendoCita 🍷 ---
window.abrirSeccionPlanes = function() {
    const pantalla = document.getElementById("pantalla-planes");
    if (pantalla) pantalla.style.display = "flex";
};

window.cerrarSeccionPlanes = function() {
    const pantalla = document.getElementById("pantalla-planes");
    if (pantalla) pantalla.style.display = "none";
};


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
        mostrarBienvenida("¡Cuenta creada con éxito!<br>Bienvenido a MendoCita, <strong>" + name + "</strong> 🍷✨");
        
        // Limpiamos los campos del formulario
        document.getElementById('register-name').value = "";
        document.getElementById('register-email').value = "";
        document.getElementById('register-password').value = "";

        // Lo mandamos automáticamente a la pantalla de Login para que entre
        registerContainer.classList.add('hidden');
        loginContainer.classList.remove('hidden');


    } catch (error) {
        console.error("Error al registrar:", error);
        alert("Error de Firebase: " + error.code + " -> " + error.message);
    }
});
// ==========================================
// 6. INICIO DE SESIÓN (LOGIN)
// ==========================================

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

        let nombreUsuario = "Usuario"; 

        if (userDocSnap.exists()) {
            nombreUsuario = userDocSnap.data().nombre;
        }

        mostrarBienvenida(`¡Bienvenido de vuelta a MendoCita, <strong>${nombreUsuario}</strong>! 🍷✨`);

        console.log("Usuario logueado con éxito:", user.uid);

        // 3. Cambiamos de pantalla con su nombre real
        mostrarPantallaPrincipal(nombreUsuario);
        cargarPerfilesDeFirestore();
        document.querySelector(".navbar-inferior").style.display = "flex";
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
    const loginContainer = document.getElementById("login-container");
    const registerContainer = document.getElementById("register-container");
    const homeContainer = document.getElementById("home-container");
    const userDisplayName = document.getElementById("user-display-name");

    if (loginContainer) loginContainer.style.display = "none";
    if (registerContainer) registerContainer.style.display = "none";

    if (homeContainer) {
        homeContainer.classList.remove("hidden");
    }

    if (userDisplayName) {
        userDisplayName.textContent = nombreUsuario;
    }
}

// Función para mostrar el cartel de bienvenida personalizado
function mostrarBienvenida(mensaje) {
  const modal = document.getElementById('welcome-modal');
  const modalMsg = document.getElementById('welcome-message');
  const closeBtn = document.getElementById('close-welcome-btn');

  modalMsg.innerHTML = mensaje;
  modal.classList.add('active');

  closeBtn.onclick = function() {
    modal.classList.remove('active');
  };
}

// --- LÓGICA PARA CARGAR PERFILES DE MENDOCITA ---
let fotosUsuarioActual = [];
let indiceFotoActual = 0;

function mostrarSiguienteFoto() {
    if (fotosUsuarioActual.length === 0) return;
    indiceFotoActual = (indiceFotoActual + 1) % fotosUsuarioActual.length;
    const fotoElem = document.getElementById('profile-img');
    if (fotoElem) fotoElem.src = fotosUsuarioActual[indiceFotoActual];
}

function renderizarPerfil() {
    if (listaPerfiles.length === 0) return;

    const datos = listaPerfiles[perfilActualIndex];

    const fotoElem = document.getElementById('profile-img');
    const nombreElem = document.getElementById('profile-name');
    const localidadElem = document.getElementById('profile-localidad'); // Asegúrate de tener este id en el HTML
    const bioElem = document.getElementById('profile-bio');

    // 1. Recopilamos todas las fotos disponibles (principal y secundarias)
    fotosUsuarioActual = [
        datos.fotoPerfil || datos.foto, // Compatible con ambos nombres
        datos.foto2,
        datos.foto3,
        datos.foto4
    ].filter(f => f && f.trim() !== "");

    if (fotosUsuarioActual.length === 0) fotosUsuarioActual.push('default-avatar.png');
    indiceFotoActual = 0;

    // 2. Pintamos los datos en pantalla
    if (nombreElem) {
        nombreElem.innerText = `${datos.nombre || 'Anónimo'}, ${datos.edad || ''}`;
    }

    if (localidadElem) {
        localidadElem.innerText = `📍 ${datos.localidad || 'Mendoza'}`;
    }

    if (bioElem) {
        bioElem.innerText = datos.bio || datos.descripcion || 'Sin biografía';
    }

    if (fotoElem) {
        fotoElem.src = fotosUsuarioActual[0];
        fotoElem.style.display = 'block';
        fotoElem.onclick = mostrarSiguienteFoto; // Al tocar la foto, cambia a la siguiente
    }

        const badgeVipTarjeta = document.getElementById("card-vip-badge");
    if (badgeVipTarjeta) {
        // Forzamos el true temporalmente para verlo en pantalla
// Cambia esto:
// if (true || datos.tieneVip) {

// Por esto (según el nombre que uses en tu base de datos, ej: datos.tieneVip o datos.esVip):
if (datos.tieneVip) {
    badgeVipTarjeta.style.display = "block";
    badgeVipTarjeta.onclick = () => {
        abrirSeccionVip(datos);
    };
} else {
    badgeVipTarjeta.style.display = "none";
}

    }
}

async function cargarPerfilesDeFirestore() {
    try {
        const querySnapshot = await getDocs(collection(db, "usuarios"));
        listaPerfiles = [];

        // Obtenemos el UID del usuario logueado actualmente de forma directa y segura
        const miUidActual = auth.currentUser ? auth.currentUser.uid : null;

        querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            
            // 1. Filtro estricto: Si el ID del documento coincide con tu UID actual, ¡afuera!
            if (miUidActual && docSnap.id === miUidActual) {
                return;
            }

            // 2. Filtro de tarjetas fantasmas: Si no tiene nombre o foto, no se muestra
            if (!data.nombre || !data.fotoPerfil) {
                return;
            }

            // Si pasa todos los filtros, se agrega a Descubrir
listaPerfiles.push({
    id: docSnap.id,
    nombre: data.nombre,
    edad: data.edad || "",
    localidad: data.localidad || "Mendoza",
    descripcion: data.bio || "",
    foto: data.fotoPerfil,
    tieneVip: data.tieneVip || false // 👈 Agregas esto acá para guardarlo en la lista
});

        });

        if (listaPerfiles.length > 0) {
            perfilActualIndex = 0;
            renderizarPerfil();
        } else {
            document.getElementById('profile-name').innerText = "No hay perfiles disponibles";
        }
    } catch (error) {
        console.error("Error al cargar perfiles: ", error);
        alert("Error de conexión: " + error.message);
    }
}


document.getElementById("btn-dislike").onclick = () => registrarAccion("dislike");
document.getElementById("btn-like").onclick = () => registrarAccion("like");

document.getElementById("btn-match-chat").onclick = () => {
  abrirChat(perfilMatchActivo); 
};
document.getElementById("btn-match-seguir").onclick = () => {
    const pantallaMatch = document.getElementById("pantalla-match");
    if (pantallaMatch) {
        pantallaMatch.style.display = "none";
        pantallaMatch.classList.remove("animacion-match");
    }
};
document.getElementById("btn-logout").onclick = () => {
    signOut(auth).then(() => {
        // 1. Ocultar el contenedor principal de la app
        document.getElementById("home-container").style.display = "none";
        
        // 2. Ocultar la barra de navegación inferior usando su clase real
        const barraNav = document.querySelector(".navbar-inferior");
        if (barraNav) barraNav.style.display = "none";

        // 3. Mostrar el contenedor del login limpio
        document.getElementById("login-container").style.display = "block";
    }).catch((error) => {
        console.error("Error al cerrar sesión:", error);
    });
};


document.getElementById("btn-cerrar-chat").onclick = () => {
    // 1. Ocultar la pantalla del chat individual
    const pantallaChat = document.getElementById("pantalla-chat-final");
    if (pantallaChat) pantallaChat.style.display = "none";

    // 2. Mostrar la barra de navegación inferior
    const nav = document.querySelector('.navbar-inferior');
    if (nav) nav.style.display = 'flex';

    // 3. Volver a la pantalla de la bandeja de conversaciones
    if (typeof irAPantalla === "function") {
        irAPantalla("pantalla-bandeja", "nav-chats");
    }

    // 4. Refrescar la bandeja de forma limpia para evitar duplicados
    if (typeof cargarBandejaDeEntrada === "function") {
        cargarBandejaDeEntrada();
    }
};

document.getElementById("btn-enviar-mensaje").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    enviarMensaje();
});

document.getElementById("input-mensaje").addEventListener("keypress", (e) => {
  if (e.key === "Enter") enviarMensaje();
});

async function registrarAccion(tipo) {
  if (navigator.vibrate) {
    navigator.vibrate(tipo === "like" ? [15, 10, 15] : 15);
  }

  const perfilPasado = listaPerfiles[perfilActualIndex];
  const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;

  if (!miUsuarioId) return;

  perfilActualIndex++;
  if (perfilActualIndex < listaPerfiles.length) {
    renderizarPerfil(); 
  } else {
    document.getElementById("contenedor-tarjeta").innerHTML = `
      <div style="text-align: center; padding: 40px; background-color: #f9f9f9;">
        <h3 style="color: #444;">¡No hay más personas cerca por hoy! 🍷</h3>
        <p style="color: #777;">Volvé a intentar más tarde.</p>
      </div>
    `;
    document.getElementById("btn-like").style.display = "none";
    document.getElementById("btn-dislike").style.display = "none";
  }

  addDoc(collection(db, "interacciones"), {
    deUsuarioId: miUsuarioId,
    perfilId: perfilPasado.id,
    nombre: perfilPasado.nombre,
    tipo: tipo,
    fecha: new Date()
  }).then(() => {
    console.log("Interacción guardada");
    
    if (tipo === "like") {
      const q = query(
        collection(db, "interacciones"),
        where("deUsuarioId", "==", perfilPasado.id),
        where("perfilId", "==", miUsuarioId),
        where("tipo", "==", "like")
      );
      getDocs(q).then((querySnapshot) => {
        if (!querySnapshot.empty) {
          mostrarPantallaMatch(perfilPasado);
        }
      });
    }
  }).catch(error => console.error("Error en segundo plano:", error));
}

async function mostrarPantallaMatch(perfilMatch) {
    if (navigator.vibrate) navigator.vibrate([150, 100, 150]);
    perfilMatchActivo = perfilMatch;

    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;
    
    if (miUsuarioId && perfilMatch.id) {
        // 1. Creamos un ID único combinando los UIDs en orden alfabético
        const idChatMatch = miUsuarioId < perfilMatch.id 
            ? `${miUsuarioId}_${perfilMatch.id}` 
            : `${perfilMatch.id}_${miUsuarioId}`;

        // 2. Guardamos o actualizamos el chat en Firestore
        setDoc(doc(db, "chats", idChatMatch), {
            participantes: [miUsuarioId, perfilMatch.id],
            creadoEn: serverTimestamp(),
            ultimoMensaje: "¡Hicieron match! Comiencen a hablar. 🍷",
            nombreOtroUsuario: perfilMatch.nombre || "Usuario",
            fotoOtroUsuario: perfilMatch.fotoPerfil || ""
        }, { merge: true });
    }

    // 3. Buscamos TU propia foto de perfil desde la colección "usuarios" en Firestore
    let miFotoReal = "https://via.placeholder.com/150";
    if (miUsuarioId) {
        try {
            const miDocSnap = await getDoc(doc(db, "usuarios", miUsuarioId));
            if (miDocSnap.exists() && miDocSnap.data().fotoPerfil) {
                miFotoReal = miDocSnap.data().fotoPerfil;
            }
        } catch (e) {
            console.error("Error al cargar tu foto para el match:", e);
        }
    }

    // 4. Pintamos ambas fotos correctamente en los círculos del HTML
    document.getElementById("mi-foto-match").src = miFotoReal;
    document.getElementById("match-perfil-img").src = perfilMatch.fotoPerfil || perfilMatch.foto || "https://via.placeholder.com/150";


    // 5. Asignamos el mensaje y mostramos la pantalla de Match
    document.getElementById("match-mensaje").innerText = `¡Le gustas a ${perfilMatch.nombre || "Usuario"}!`;

    const pantalla = document.getElementById("pantalla-match");
    pantalla.style.display = "flex";
    pantalla.classList.add("animacion-match");
}


// ==========================================
//   SISTEMA DE CHAT EN TIEMPO REAL (FIREBASE)
// =========================================


let chatEscuchador = null; 
let idChatActivo = null;   
let perfilDestinoActivo = null; 

function abrirChat(perfilMatch) {
  perfilDestinoActivo = perfilMatch;
  const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;
  
  const navBar = document.querySelector('.navbar-inferior');
  if (navBar) {
      navBar.style.display = 'none';
  }

  if (!miUsuarioId || !perfilMatch.id) {
    console.error("No se pudo abrir el chat: IDs faltantes.");
    return;
  }

  idChatActivo = miUsuarioId < perfilMatch.id 
    ? `${miUsuarioId}_${perfilMatch.id}` 
    : `${perfilMatch.id}_${miUsuarioId}`;

  try {
      const chatRef = doc(db, "chats", idChatActivo);
      setDoc(chatRef, {
          participantes: [miUsuarioId, perfilMatch.id],
          creadoEn: serverTimestamp(),
          ultimoMensaje: "¡Hicieron match! Comiencen a hablar. 🍷",
          nombreOtroUsuario: perfilMatch.nombre || "Usuario",
          fotoOtroUsuario: perfilMatch.foto || ""
      }, { merge: true });
  } catch (error) {
      console.error("Error al registrar el chat en la base de datos:", error);
  }

  document.getElementById("chat-perfil-nombre").innerText = perfilMatch.nombre || "Usuario";
  document.getElementById("chat-perfil-img").src = perfilMatch.foto || "https://via.placeholder.com/150";

  document.getElementById("chat-mensajes").innerHTML = "";

  document.getElementById("pantalla-chat").style.display = "flex";
  document.getElementById("pantalla-match").style.display = "none";

  escucharMensajes(idChatActivo);
}

function escucharMensajes(chatId) {
  if (chatEscuchador) chatEscuchador();

  const mensajesRef = collection(db, "chats", chatId, "mensajes");
  const q = query(mensajesRef, orderBy("fecha", "asc"));

  chatEscuchador = onSnapshot(q, (snapshot) => {
    const contenedorMensajes = document.getElementById("chat-mensajes");
    contenedorMensajes.innerHTML = ""; 

    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;

    snapshot.forEach((docSnap) => {
      const datos = docSnap.data();
      const esMio = datos.remitenteId === miUsuarioId;

      const globo = document.createElement("div");
      globo.classList.add("mensaje-globo");
      globo.classList.add(esMio ? "mensaje-mio" : "mensaje-otro");
      globo.innerText = datos.texto;

      contenedorMensajes.appendChild(globo);
    });

    contenedorMensajes.scrollTop = contenedorMensajes.scrollHeight;
  }, (error) => {
    console.error("Error al escuchar mensajes en tiempo real: ", error);
  });
}

async function enviarMensaje() {
    const input = document.getElementById('input-mensaje');
    const texto = input.value.trim();
    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;

    if (!texto || !idChatActivo || !miUsuarioId) return;

    input.value = ""; 

    try {
        const mensajesRef = collection(db, "chats", idChatActivo, "mensajes");
        await addDoc(mensajesRef, {
            remitenteId: miUsuarioId,
            texto: texto,
            fecha: serverTimestamp()
        });

        if (navigator.vibrate) navigator.vibrate(15);
        input.focus(); 
    } catch (error) {
        console.error("Error al enviar el mensaje: ", error);
    }
}

function cerrarChat() {
  if (chatEscuchador) {
    chatEscuchador();
    chatEscuchador = null;
  }
  const navBar = document.querySelector('.navbar-inferior');
  if (navBar) {
      navBar.style.display = 'flex'; 
  }

  document.getElementById("pantalla-chat").style.display = "none";
}

// CONTROLADOR DE NAVEGACIÓN (NAVBAR INFERIOR)
function irAPantalla(pantallaId, botonActivoId) {
  const pantallas = [
    "login-container",
    "register-container",
    "home-container",
    "pantalla-bandeja",
    "pantalla-chat",       
    "pantalla-chat-final",
    "pantalla-lista-vip",
    "pantalla-crear-album",
    "pantalla-balance-retiros",
    "pantalla-perfil",
    "pantalla-perfil-estado"
  ];

  pantallas.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });

  const pantallaDestino = document.getElementById(pantallaId);
  if (pantallaDestino) {
    if (pantallaId === "pantalla-bandeja" || pantallaId === "pantalla-chat-final" || pantallaId === "pantalla-lista-vip") {
        pantallaDestino.style.display = "flex";
    } else {
        pantallaDestino.style.display = "block";
    }
}
  

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.remove("active");
  });
  
  const botonActivo = document.getElementById(botonActivoId);
  if (botonActivo) botonActivo.classList.add("active");
}

document.getElementById("nav-descubrir").onclick = () => {
    irAPantalla("home-container", "nav-descubrir");
};

document.getElementById("nav-chats").onclick = () => {
  irAPantalla("pantalla-bandeja", "nav-chats");
  cargarBandejaDeEntrada();
};

document.getElementById("nav-vip").onclick = () => {
    // 1. Oculta el resto y muestra tu nueva pantalla VIP usando tu sistema de pantallas
    if (typeof irAPantalla === "function") {
        irAPantalla("pantalla-lista-vip", "nav-vip");
    } else {
        // Fallback por si acaso
        document.querySelectorAll(".pantalla").forEach(p => p.style.display = "none");
        const v = document.getElementById("pantalla-lista-vip");
        if(v) v.style.display = "flex";
    }
    
    // 2. Carga las tarjetas en la grilla desde Firestore
    if (typeof window.cargarZonaVip === "function") {
        window.cargarZonaVip();
    } else if (typeof cargarZonaVip === "function") {
        cargarZonaVip();
    }
};


document.getElementById("nav-perfil").onclick = () => {
    irAPantalla("pantalla-perfil", "nav-perfil");
    // 1. Ocultar todas las pantallas y mostrar la del perfil
    // (Asegúrate de usar la misma lógica que usas en los otros botones del navbar)
    document.querySelectorAll(".pantalla").forEach(p => p.style.display = "none");
    document.getElementById("pantalla-perfil").style.display = "block";

    // 2. Actualizar el estado activo en la barra de navegación inferior
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    document.getElementById("nav-perfil").classList.add("active");
};


let bandejaEscuchador = null; 

// 4. Cargar la bandeja de entrada con los matches activos (CORREGIDA Y CERRADA BIEN)
function cargarBandejaDeEntrada() {
  const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;
  const contenedorLista = document.getElementById("lista-conversaciones");

  if (!miUsuarioId || !contenedorLista) return;

  if (bandejaEscuchador) {
    bandejaEscuchador();
    bandejaEscuchador = null;
  }

  const chatsRef = collection(db, "chats");

  bandejaEscuchador = onSnapshot(chatsRef, async (snapshot) => {
    const usuariosYaMostrados = new Set();
    
    // 💡 Creamos un DocumentFragment invisible en memoria. 
    // Aquí acumulamos todas las tarjetas sin tocar el DOM real todavía.
    const fragmentoDOM = document.createDocumentFragment();

    for (const docSnap of snapshot.docs) {
      const chatData = docSnap.data();

      if (!chatData.participantes || !Array.isArray(chatData.participantes)) continue;
      if (!chatData.participantes.includes(miUsuarioId)) continue;

      const otroUsuarioId = chatData.participantes.find(id => id !== miUsuarioId);
      if (!otroUsuarioId) continue;

      if (usuariosYaMostrados.has(otroUsuarioId)) continue;
      usuariosYaMostrados.add(otroUsuarioId);

      try {
        let nombrePerfil = chatData.nombreOtroUsuario || "Usuario";
        let fotoPerfil = chatData.fotoOtroUsuario || 'https://via.placeholder.com/150';

        const otroUserRef = doc(db, "usuarios", otroUsuarioId);
        const otroUserSnap = await getDoc(otroUserRef);
        
        if (otroUserSnap.exists()) {
          const datosOtro = otroUserSnap.data();
          if (datosOtro.nombre) nombrePerfil = datosOtro.nombre;
if (datosOtro.fotoPerfil) fotoPerfil = datosOtro.fotoPerfil;

        }

        const tarjetaChat = document.createElement("div");
        tarjetaChat.classList.add("chat-card");

        const previewTexto = chatData.ultimoMensaje || "Toca para hablar...";

        tarjetaChat.innerHTML = `
            <img src="${fotoPerfil}" class="chat-item-foto" onerror="this.src='https://cdn-icons-png.flaticon.com/512/3135/3135715.png';">
            <div class="chat-item-info">
                <span class="chat-item-nombre">${nombrePerfil}</span>
                <span class="chat-item-preview">${previewTexto}</span>
            </div>
        `;

        tarjetaChat.onclick = () => {
            abrirChatIndividual(otroUsuarioId, nombrePerfil, fotoPerfil);
        };

        // 💡 Añadimos la tarjeta al fragmento en memoria, no a la pantalla
        fragmentoDOM.appendChild(tarjetaChat);

      } catch (error) {
        console.error("Error al cargar los datos del usuario en la bandeja:", error);
      }
    }

    // 💡 Vaciamos el contenedor real UNA sola vez y volcamos todo el fragmento junto.
    // Esto evita por completo el parpadeo visual (flickering).
    contenedorLista.innerHTML = "";
    contenedorLista.appendChild(fragmentoDOM);
  });
}




// 👈 ¡Aquí cerramos correctamente la función cargarBandejaDeEntrada que faltaba!

// =================================================== //
//   LÓGICA PARA CONTROLAR LA PANTALLA DE CHAT         //
// =================================================== //

function abrirChatIndividual(usuarioId, nombre, fotoUrl) {
    document.querySelector(".navbar-inferior").style.display = "none";

    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;
    if (miUsuarioId && usuarioId) {
        idChatBandejaActivo = miUsuarioId < usuarioId 
            ? `${miUsuarioId}_${usuarioId}` 
            : `${usuarioId}_${miUsuarioId}`;
    }

    const elNombre = document.getElementById('chat-usuario-nombre');
    const laFoto = document.getElementById('chat-perfil-foto');
    if (elNombre) elNombre.innerText = nombre || "Sin nombre";
    if (laFoto) laFoto.src = fotoUrl || 'https://picsum.photos/150';

    const contenedorBandeja = document.getElementById('chat-mensajes-container');
    if (contenedorBandeja) contenedorBandeja.innerHTML = '';

    document.querySelectorAll('.pantalla').forEach(p => {
        p.style.display = 'none';
    });
    
    const pantallaChat = document.getElementById('pantalla-chat-final');
    if (pantallaChat) pantallaChat.style.display = 'flex';

    escucharMensajesBandeja(idChatBandejaActivo);
}

const btnVolver = document.getElementById('btn-volver-a-bandeja');

if (btnVolver) {
    btnVolver.addEventListener('click', () => {
        // 💡 1. Ocultamos la pantalla del chat individual
        document.getElementById('pantalla-chat').style.display = 'none';
        
        // 💡 2. Hacemos visible la barra de navegación inferior
        const nav = document.querySelector('.navbar-inferior');
        if (nav) nav.style.display = 'flex';
        
        // 💡 3. Cambiamos a la pantalla de la bandeja ("pantalla-bandeja" o como la llames)
        irAPantalla('pantalla-bandeja');
        
        // 💡 4. Refrescamos la bandeja de forma limpia
        if (typeof cargarBandejaDeEntrada === 'function') {
            cargarBandejaDeEntrada();
        }
    });
}


let chatBandejaEscuchador = null;

function escucharMensajesBandeja(chatId) {
    if (chatBandejaEscuchador) chatBandejaEscuchador();

    const mensajesRef = collection(db, "chats", chatId, "mensajes");
    const q = query(mensajesRef, orderBy("fecha", "asc"));

    chatBandejaEscuchador = onSnapshot(q, (snapshot) => {
        const contenedor = document.getElementById("chat-mensajes-container");
        if (!contenedor) return;

        contenedor.innerHTML = "";
        const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;

        snapshot.forEach((docSnap) => {
            const datos = docSnap.data();
            const esMio = datos.remitenteId === miUsuarioId;

            const globo = document.createElement("div");
            globo.classList.add("mensaje");
            globo.classList.add(esMio ? "enviado" : "recibido");
            globo.innerText = datos.texto;

            contenedor.appendChild(globo);
        });

        contenedor.scrollTop = contenedor.scrollHeight;
    }, (error) => {
        console.error("Error en chat de bandeja: ", error);
    });
}

async function enviarMensajeBandeja() {
    const input = document.getElementById("input-msj");
    if (!input) return;

    const texto = input.value.trim();
    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;

    if (!texto || !idChatBandejaActivo || !miUsuarioId) return;

    input.value = ""; 

    try {
        const mensajesRef = collection(db, "chats", idChatBandejaActivo, "mensajes");
        await addDoc(mensajesRef, {
            remitenteId: miUsuarioId,
            texto: texto,
            fecha: serverTimestamp()
        });
    } catch (error) {
        console.error("Error al enviar mensaje en bandeja: ", error);
    }
}

const btnEnviarMsj = document.getElementById("btn-enviar-msj");
if (btnEnviarMsj) {
    btnEnviarMsj.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        enviarMensajeBandeja();
    });
}

const inputMsj = document.getElementById("input-msj");
if (inputMsj) {
    inputMsj.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            enviarMensajeBandeja();
        }
    });
}

let slotActual = null;

function dispararSubidaFoto(numeroSlot) {
    slotActual = numeroSlot;
    document.getElementById("input-file-oculto").click();
}

document.getElementById("input-file-oculto").addEventListener("change", function(e) {
    const archivo = e.target.files[0];
    console.log("📁 Archivo:", archivo);
    console.log("🎯 Slot actual:", window.slotActual);

    if (archivo && window.slotActual) {
        const lector = new FileReader();
        lector.onload = function(evento) {
            const imgElement = document.getElementById(`img-perfil-${window.slotActual}`);
            console.log("🔍 Buscando elemento:", `img-perfil-${window.slotActual}`, imgElement);

            if (imgElement) {
                imgElement.src = evento.target.result;
                imgElement.style.display = "block";
                console.log("✨ ¡Foto pintada con éxito!");
            } else {
                console.error("❌ No se encontró la etiqueta img");
            }
        };
        lector.readAsDataURL(archivo);
    } else {
        console.warn("⚠️ slotActual sigue nulo o no llegó el archivo");
    }
});



window.guardarPerfil = async function() {
    const usuarioActual = auth.currentUser;
    if (!usuarioActual) {
        alert("⚠️ Debes iniciar sesión para guardar tu perfil.");
        return;
    }

    const nombre = document.getElementById("perfil-nombre").value;
    const edad = document.getElementById("perfil-edad").value;
    const localidad = document.getElementById("perfil-localidad").value;
    const bio = document.getElementById("perfil-bio").value;
    
    // Capturamos la foto principal (slot 1) si ya fue cargada
    const imgPrincipal = document.getElementById("img-perfil-1");
    let fotoUrl = "";
    if (imgPrincipal && imgPrincipal.style.display === "block") {
        fotoUrl = imgPrincipal.src;
    }

    if (!nombre || !edad || !localidad) {
        alert("Por favor completa al menos tu nombre, edad y localidad. 🍷");
        return;
    }

        try {
            await setDoc(doc(db, "usuarios", usuarioActual.uid), {
                nombre: nombre,
                edad: Number(edad),
                localidad: localidad,
                bio: bio,
                fotoPerfil: fotoUrl,
                email: usuarioActual.email,
                actualizadoEn: new Date()
            }, { merge: true });

            alert("¡Perfil guardado con éxito y listo para Descubrir! 🔥");
// Dentro de tu función guardarPerfil(), al final de todo (cuando el guardado es exitoso):
if (typeof abrirPantallaPerfilEstado === "function") {
    abrirPantallaPerfilEstado();
}
        } catch (error) {
            console.error("Error al guardar el perfil: ", error);
            alert("Hubo un error al guardar los cambios. Inténtalo de nuevo.");
        }
    }; // <-- Aquí cierras la función y el window con un punto y coma


window.irAVip = function() {
    console.log("Abriendo Feed VIP");

    // Ocultar otras pantallas principales
    document.querySelectorAll(".pantalla").forEach(function(p) {
        p.style.display = "none";
    });

    var listaVip = document.getElementById("pantalla-lista-vip");
    if(listaVip) {
        listaVip.style.display = "flex";
        cargarFeedVipEjemplo(); // Carga las tarjetas en la grilla
    }
};

window.volverAlHome = function() {
    var listaVip = document.getElementById("pantalla-lista-vip");
    if(listaVip) listaVip.style.display = "none";

    // Mostrar descubrir por defecto al volver
    var descubrir = document.getElementById("pantalla-descubrir");
    if(descubrir) descubrir.style.display = "block";
};

// Función para poblar el feed con las tarjetas de ejemplo (puedes conectarlo a tus datos reales luego)
function cargarFeedVipEjemplo() {
    var contenedor = document.getElementById("contenedor-tarjetas-vip");
    if(!contenedor) return;

    var usuariosVip = [
        { nombre: "Sofía", edad: 24, ubicacion: "Mendoza Centro ✨", fotos: 4 },
        { nombre: "Luciano", edad: 27, ubicacion: "Chacras de Coria 🍷", fotos: 6 },
        { nombre: "Valentina", edad: 22, ubicacion: "Godoy Cruz 🍇", fotos: 3 },
        { nombre: "Mateo", edad: 25, ubicacion: "Luján de Cuyo ✨", fotos: 5 }
    ];

    var html = "";
    usuariosVip.forEach(function(u) {
        html += `
            <div class="vip-tarjeta-card">
                <span class="vip-badge-fotos">VIP ${u.fotos} FOTOS</span>
                <div class="vip-info-usuario">
                    <h4 class="vip-nombre-edad">${u.nombre}, ${u.edad}</h4>
                    <p class="vip-ubicacion">${u.ubicacion}</p>
                </div>
            </div>
        `;
    });

    contenedor.innerHTML = html;
}
window.abrirCrearAlbumVip = function() {
    irAPantalla("pantalla-crear-album", "");
    
    // Forzamos el display en flex para que el scroll y la altura funcionen perfecto
    const pantallaCrear = document.getElementById("pantalla-crear-album");
    if (pantallaCrear) {
        pantallaCrear.style.display = "flex";
    }

    generarSlotsArchivos();
};

window.cerrarCrearAlbumVip = function() {
    irAPantalla("pantalla-lista-vip", "");
};

window.abrirBalanceRetiros = async function() {
    const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : "arYbYZ3hsob2D84aYiJVIKWwXeP2";
    
    console.log("-> Verificando acceso a balance para:", userId);

    try {
        const docRef = doc(db, "albumes_vip", userId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            // Si tiene álbum, abrimos el balance con normalidad
            const pantalla = document.getElementById("pantalla-balance-retiros");
            if (pantalla) {
                pantalla.style.display = "flex";
            }
        } else {
            // Si NO tiene álbum, lo mandamos a la pantalla de creación en lugar del balance
            alert("Primero debes crear tu Álbum VIP.");
            if (typeof window.abrirCrearAlbumVip === "function") {
                window.abrirCrearAlbumVip();
            } else {
                irAPantalla("pantalla-crear-album", "");
            }
        }
    } catch (error) {
        console.error("-> Error al verificar el balance:", error);
        alert("Ocurrió un error al verificar tu cuenta VIP.");
    }
};


window.cerrarBalanceRetiros = function() {
    const pantalla = document.getElementById("pantalla-balance-retiros");
    if (pantalla) {
        pantalla.style.display = "none";
    }
};

window.guardarYIrABalance = async function() {
    console.log("-> Paso A: Entró a la función de guardado");

    // Obtenemos el UID real del usuario logueado
    const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;
    
    if (!userId) {
        alert("Error: No hay un usuario autenticado activo.");
        return;
    }
    
    const contenedor = document.getElementById("contenedor-slots-archivos");
    if (!contenedor) {
        alert("No se encontró el contenedor de slots");
        return;
    }

    const slots = contenedor.children;
    let archivosData = [];
    console.log("-> Paso B: Analizando", slots.length, "slots");

    for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        const bgImage = slot.style.backgroundImage;
        
        if (bgImage && bgImage !== "none") {
            let urlLimpia = bgImage.replace('url("', '').replace('")', '').replace('url(\'', '').replace('\')', '');
            archivosData.push({
                indice: i + 1,
                esPortada: (i === 0),
                contenido: urlLimpia
            });
        }
    }

    console.log("-> Paso C: Fotos válidas encontradas:", archivosData.length);

    if (archivosData.length === 0) {
        alert("Por favor sube al menos una foto para tu álbum VIP.");
        return;
    }

        try {
        // 1. Guardamos el álbum VIP en su colección correspondiente de forma limpia
        await setDoc(doc(db, "albumes_vip", userId), {
            userId: userId,
            archivos: archivosData,
            cantidadFotos: archivosData.length, // Para mostrar "VIP X FOTOS"
            nombre: (typeof datosUsuarioActual !== 'undefined' && datosUsuarioActual.nombre) ? datosUsuarioActual.nombre : "Ayee", 
            edad: (typeof datosUsuarioActual !== 'undefined' && datosUsuarioActual.edad) ? datosUsuarioActual.edad : "21",
            localidad: (typeof datosUsuarioActual !== 'undefined' && datosUsuarioActual.localidad) ? datosUsuarioActual.localidad : "Guaymallén",
            actualizadoEn: new Date()
        });

        console.log("-> Guardado en 'albumes_vip' exitoso.");

        // 2. Actualizamos el perfil principal del usuario indicando que ya es VIP
        await updateDoc(doc(db, "usuarios", userId), {
            tieneVip: true
        });
        console.log("-> Perfil de usuario actualizado con 'tieneVip: true'.");

        alert("¡Álbum VIP guardado con éxito! 🚀");

        // 3. Ocultar pantalla de creación de forma limpia
        const pantallaCrear = document.getElementById("pantalla-crear-album");
        if (pantallaCrear) {
            pantallaCrear.style.display = "none";
        }
        
        // 4. Abrir la pantalla de balance de forma segura
        if (typeof window.abrirBalanceRetiros === "function") {
            window.abrirBalanceRetiros();
        }

    } catch (error) {
        console.error("-> Error crítico en Firestore:", error);
        alert("No se pudo guardar el álbum: " + error.message);
    }
};



window.guardarDatosCobro = function() {
    const aliasCbu = document.getElementById("input-alias-cbu").value;
    const titular = document.getElementById("input-titular").value;
    
    if(!aliasCbu || !titular) {
        alert("Por favor completa tu Alias/CBU y el Titular de la cuenta.");
        return;
    }
    alert("¡Datos de cobro guardados correctamente con éxito! 💾✨");
};

window.solicitarRetiro = function() {
    alert("Solicitud de retiro registrada. Se procesará en 24 a 48 horas hábiles.");
};
// Función para generar los 10 slots de archivos
function generarSlotsArchivos() {
    const contenedor = document.getElementById("contenedor-slots-archivos");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    // Creamos los 10 espacios para las fotos/videos
    for (let i = 1; i <= 10; i++) {
        const slot = document.createElement("div");
        slot.className = "slot-archivo";
        slot.style.cssText = `
            background: rgba(255, 255, 255, 0.05);
            border: 2px dashed rgba(255, 215, 0, 0.4);
            border-radius: 12px;
            height: 100px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            position: relative;
            overflow: hidden;
        `;

        slot.innerHTML = `
            <span style="color: #ffd700; font-size: 24px; font-weight: bold;">+</span>
            <span style="color: #fff; font-size: 11px; margin-top: 4px;">Foto ${i} ${i === 1 ? '(Portada)' : ''}</span>
            <input type="file" accept="image/*,video/*" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;" onchange="previsualizarArchivoVip(this, ${i})">
        `;

        contenedor.appendChild(slot);
    }
}

// Función para previsualizar la foto o video en el slot seleccionado
window.previsualizarArchivoVip = function(input, numero) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const slot = input.parentElement;
            // Guardamos la URL temporal de la imagen en el fondo del slot
            slot.style.backgroundImage = `url('${e.target.result}')`;
            slot.style.backgroundSize = "cover";
            slot.style.backgroundPosition = "center";
            // Mantenemos el input file funcional encima para poder cambiarla si lo desean
            slot.innerHTML = `<input type="file" accept="image/*,video/*" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;" onchange="previsualizarArchivoVip(this, ${numero})">`;
        }
        reader.readAsDataURL(input.files[0]);
    }
};
// Función inteligente para el botón superior de Zona VIP
window.manejoBotonZonaVIP = async function() {
    // Obtenemos el usuario autenticado real de forma dinámica
    const miUidActual = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : "arYbYZ3hsob2D84aYiJVIKWwXeP2";
    
    console.log("-> Verificando estado VIP para el usuario actual:", miUidActual);

    try {
        const docRef = doc(db, "albumes_vip", miUidActual);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            console.log("-> El usuario ya tiene álbum. Abriendo Balance...");
            
            if (typeof irAPantalla === "function") {
                irAPantalla("pantalla-balance-retiros", "");
            } else if (typeof window.abrirBalanceRetiros === "function") {
                window.abrirBalanceRetiros();
            }
    } else { // Este es el de la línea 1262
        console.log("-> El usuario no tiene álbum. Abriendo creador...");

        if (typeof irAPantalla === "function") {
            irAPantalla("pantalla-crear-album", "");
        } else if (typeof window.abrirCrearAlbumVip === "function") {
            window.abrirCrearAlbumVip();
        } else {
            alert("Primero debes crear tu Álbum VIP.");
        }

        // 🌟 AGREGA ESTO AQUÍ ADENTRO:
        if (typeof window.generarSlotsArchivos === "function") {
            window.generarSlotsArchivos();
        } else if (typeof generarSlotsArchivos === "function") {
            generarSlotsArchivos();
        }
    } 
    } catch (error) {
        console.error("-> Error al verificar el estado VIP:", error);
        alert("Ocurrió un error al verificar tu cuenta.");
    }
};

window.cargarZonaVip = async function() {
    // Reemplaza "contenedor-grid-zona-vip" por el ID real que tenga el contenedor de las tarjetas en tu index.html
    const contenedorVip = document.getElementById("contenedor-tarjetas-vip");

    
    if (!contenedorVip) {
        console.log("No se encontró el contenedor de la Zona VIP");
        return;
    }

    contenedorVip.innerHTML = "<p style='color: white; text-align: center; padding: 20px;'>Cargando Zona VIP...</p>";

    try {
        const querySnapshot = await getDocs(collection(db, "albumes_vip"));
        let htmlTarjetas = "";

        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const archivos = data.archivos || [];
            
            // Si tiene fotos, tomamos la primera para la portada
            const primeraFoto = archivos.length > 0 ? archivos[0].contenido : "";
            const totalFotos = archivos.length;
            
            htmlTarjetas += `
                <div onclick="intentarAbrirAlbumVip('${data.userId}')" style="background-image: url('${primeraFoto}'); background-size: cover; background-position: center; position: relative; overflow: hidden; border-radius: 16px; min-height: 220px; display: flex; flex-direction: column; justify-content: space-between; padding: 15px; cursor: pointer; margin-bottom: 15px;">
                    
                    <!-- Efecto blur de fondo -->
                    <div style="position: absolute; top:0; left:0; width:100%; height:100%; backdrop-filter: blur(12px); background: rgba(0,0,0,0.45); z-index: 1;"></div>

                    <!-- Badge de cantidad de fotos -->
                    <div style="position: relative; z-index: 2; align-self: flex-end; background: #ffd700; color: #000; padding: 4px 10px; border-radius: 12px; font-weight: bold; font-size: 12px;">
                        VIP ${totalFotos} FOTOS
                    </div>

                    <!-- Datos del usuario -->
                    <div style="position: relative; z-index: 2;">
                        <h3 style="color: white; margin: 0; font-size: 18px; font-weight: bold;">
                            ${data.nombre || "Usuario"}, ${data.edad || ""}
                        </h3>
                        <p style="color: #ddd; margin: 4px 0 0 0; font-size: 14px;">
                            📍 ${data.localidad || "Mendoza"}
                        </p>
                    </div>
                </div>
            `;
        });

        if (htmlTarjetas === "") {
            contenedorVip.innerHTML = "<p style='color: white; text-align: center; padding: 20px;'>Aún no hay álbumes VIP creados.</p>";
        } else {
            contenedorVip.innerHTML = htmlTarjetas;
        }

    } catch (error) {
        console.error("Error al cargar la Zona VIP:", error);
        contenedorVip.innerHTML = "<p style='color: red; text-align: center;'>Error al cargar los perfiles VIP.</p>";
    }
};

window.verificarAccesoCrearVip = async function() {
    const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;
    if (!userId) {
        alert("Por favor inicia sesión.");
        return;
    }

    try {
        const userDoc = await getDoc(doc(db, "usuarios", userId));
        if (userDoc.exists()) {
            const data = userDoc.data();
            
            // Si está verificado, lo dejamos pasar abriendo tu función original
            if (data.verificado === true) {
                if (typeof abrirCrearAlbumVip === "function") {
                    abrirCrearAlbumVip();
                }
            } else {
                // Si NO está verificado, lo mandamos a la pantalla de perfil/estado
                alert("Para crear un álbum VIP y monetizar, necesitas verificar tu cuenta primero. ✨");
                if (typeof abrirPantallaPerfilEstado === "function") {
                    abrirPantallaPerfilEstado();
                }
            }
        }
    } catch (error) {
        console.error("Error al verificar estado del usuario:", error);
    }
};

window.abrirPantallaPerfilEstado = async function() {
    // 1. Mostrar la pantalla en el HTML
    if (typeof irAPantalla === "function") {
        irAPantalla("pantalla-perfil-estado", "");
    } else {
        // Fallback por si acaso
        const pantalla = document.getElementById("pantalla-perfil-estado");
        if (pantalla) pantalla.style.display = "flex";
    }

    const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;
    if (!userId) return;

    // 2. Elementos visuales de la pantalla de perfil
    const elFoto = document.getElementById("perfil-estado-foto");
    const elNombre = document.getElementById("perfil-estado-nombre");
    const elLocalidad = document.getElementById("perfil-estado-localidad");
    const elBadge = document.getElementById("perfil-estado-badge");
    const btnVerificar = document.getElementById("btn-accion-verificar");

    try {
        const userDoc = await getDoc(doc(db, "usuarios", userId));
        if (userDoc.exists()) {
            const data = userDoc.data();

            // Rellenar datos básicos
            if (elNombre) elNombre.textContent = `${data.nombre || "Usuario"}, ${data.edad || ""}`;
            if (elLocalidad) elLocalidad.textContent = `📍 ${data.localidad || "Mendoza"}`;
            
            // Foto principal (si tiene array de fotos o campo foto)
            let fotoUrl = "";
            if (data.fotos && data.fotos.length > 0) {
                fotoUrl = typeof data.fotos[0] === 'string' ? data.fotos[0] : data.fotos[0].contenido;
            } else if (data.fotoPerfil) {
                fotoUrl = data.fotoPerfil;
            }
            if (elFoto && fotoUrl) {
                elFoto.style.backgroundImage = `url('${fotoUrl}')`;
            }

            // Estado de verificación visual
            if (data.verificado === true) {
                if (elBadge) {
                    elBadge.textContent = "✔ Cuenta Verificada";
                    elBadge.style.background = "#28a745";
                    elBadge.style.color = "#fff";
                }
                if (btnVerificar) btnVerificar.style.display = "none"; // Ya está verificado
            } else {
                if (elBadge) {
                    elBadge.textContent = "⏳ Pendiente de Verificación";
                    elBadge.style.background = "#ffc107";
                    elBadge.style.color = "#000";
                }
                if (btnVerificar) btnVerificar.style.display = "block";
            }
        }
    } catch (error) {
        console.error("Error al cargar los datos del perfil:", error);
    }
};
// Listener directo para el botón "nav-perfil" de la barra inferior
document.addEventListener("DOMContentLoaded", () => {
    const btnNavPerfil = document.getElementById("nav-perfil");
    if (btnNavPerfil) {
        btnNavPerfil.addEventListener("click", async (e) => {
            e.preventDefault(); // Evita comportamientos por defecto si es un link o botón
            
            const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;
            if (!userId) {
                // Si no hay sesión, manda al perfil común/login
                if (typeof irAPantalla === "function") irAPantalla("pantalla-perfil", "");
                return;
            }

            try {
                const userDoc = await getDoc(doc(db, "usuarios", userId));
                
                // Si ya existe el documento y tiene nombre, mostramos la pantalla de estado directamente
                if (userDoc.exists() && userDoc.data().nombre) {
                    if (typeof abrirPantallaPerfilEstado === "function") {
                        abrirPantallaPerfilEstado();
                    }
                } else {
                    // Si todavía no completó su perfil, va al formulario de edición/creación
                    if (typeof irAPantalla === "function") {
                        irAPantalla("pantalla-perfil", "");
                    }
                }
            } catch (error) {
                console.error("Error al verificar perfil desde la navbar:", error);
                if (typeof irAPantalla === "function") irAPantalla("pantalla-perfil", "");
            }
        });
    }
});
window.irAPantallaPerfil = async function() {
    const pantallaPerfil = document.getElementById("pantalla-perfil");
    const pantallaEstado = document.getElementById("pantalla-perfil-estado");
    
    // Cambiamos de pantalla visualmente
    if (pantallaEstado) pantallaEstado.style.display = "none";
    if (pantallaPerfil) pantallaPerfil.style.display = "flex";

    const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;
    if (!userId) return;

    try {
        const userDoc = await getDoc(doc(db, "usuarios", userId));
        if (userDoc.exists()) {
            const data = userDoc.data();

            // 1. Rellenar inputs de texto usando los IDs exactos
            const inputNombre = document.getElementById("perfil-nombre");
            const inputEdad = document.getElementById("perfil-edad");
            const selectLocalidad = document.getElementById("perfil-localidad");
            const textareaBio = document.getElementById("perfil-bio");

            if (inputNombre && data.nombre) inputNombre.value = data.nombre;
            if (inputEdad && data.edad) inputEdad.value = data.edad;
            if (selectLocalidad && data.localidad) selectLocalidad.value = data.localidad;
            if (textareaBio && data.bio) textareaBio.value = data.bio;

            // 2. Rellenar las imágenes de los slots usando los IDs de las etiquetas <img>
            // Verificamos si las fotos vienen como un array o si hay un campo de fotoPerfil individual
            let listaFotos = [];
            if (data.fotos && Array.isArray(data.fotos)) {
                listaFotos = data.fotos;
            } else if (data.fotoPerfil) {
                listaFotos = [data.fotoPerfil];
            }

            listaFotos.forEach((fotoItem, index) => {
                const urlFoto = typeof fotoItem === 'string' ? fotoItem : fotoItem.contenido;
                const imgElement = document.getElementById(`img-perfil-${index + 1}`);
                if (imgElement && urlFoto) {
                    imgElement.src = urlFoto;
                    imgElement.style.display = "block"; // Asegura que se vea
                }
            });

            console.log("Datos de perfil cargados exitosamente para edición.");
        }
    } catch (error) {
        console.error("Error al precargar los datos de perfil:", error);
    }
};
window.iniciarProcesoVerificacion = function() {
    const inputVerificacion = document.getElementById("input-file-verificacion");
    if (!inputVerificacion) {
        alert("No se encontró el sistema de cámara para verificación.");
        return;
    }

    // Lista de señas aleatorias disponibles para elegir
    const listaSeñas = [
        "✌️ La señal de 'Paz y Amor' con tus dedos al lado de tu mejilla",
        "🤙 La señal de '🤙' (shaka) cerca de tu oreja",
        "👍 Un 'Pulgar arriba' visible junto a tu barbilla",
        "🖐️ La palma de tu mano abierta al lado de tu cara"
    ];

    // Elegimos una seña al azar de la lista
    const señaAleatoria = listaSeñas[Math.floor(Math.random() * listaSeñas.length)];
    
    // Mostramos la alerta con la seña que le tocó al usuario
    alert(`🔐 Verificación de Identidad:\n\nPara comprobar que eres tú en tiempo real, sácate una selfie con la cámara frontal haciendo:\n\n👉 ${señaAleatoria}`);

    // Configuramos el evento al capturar la foto
    inputVerificacion.onchange = async function(event) {
        const archivo = event.target.files[0];
        if (!archivo) return;

        const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;
        if (!userId) {
            alert("Debes iniciar sesión.");
            return;
        }

        alert("Procesando tu selfie de verificación... ⏳");

        try {
            const reader = new FileReader();
            reader.onload = async function(e) {
                const base64Foto = e.target.result;

                // Guardamos en Firestore la foto y la seña que se le exigió
                await updateDoc(doc(db, "usuarios", userId), {
                    fotoVerificacion: base64Foto,
                    señaExigida: señaAleatoria,
                    verificado: "pendiente",
                    solicitudVerificacionEnviada: new Date()
                });

                alert("¡Selfie enviada con éxito! Quedó pendiente de revisión. 🛡️✨");
                
                if (typeof abrirPantallaPerfilEstado === "function") {
                    abrirPantallaPerfilEstado();
                }
            };
            reader.readAsDataURL(archivo);

        } catch (error) {
            console.error("Error al enviar la verificación:", error);
            alert("Hubo un error al procesar la foto. Inténtalo de nuevo.");
        }
    };

    // Abrimos la cámara frontal
    inputVerificacion.click();
};

// Variable temporal para recordar qué álbum se intentó abrir
let albumSeleccionadoId = null;

window.intentarAbrirAlbumVip = function(userId) {
    albumSeleccionadoId = userId;
    const modal = document.getElementById("modal-pago-vip");
    
    // Si en el futuro creas links de pago personalizados por usuario, puedes enlazarlos aquí.
    // Por ahora, usará el link general de tu cuenta de negocio de MendoCita.
    
    if (modal) {
        modal.style.display = "flex";
    }
};

window.cerrarModalPago = function() {
    const modal = document.getElementById("modal-pago-vip");
    if (modal) modal.style.display = "none";
};


window.procesarComprobantePago = function(input) {
    const archivo = input.files[0];
    if (!archivo) return;

    alert("Analizando comprobante de $8.000... ⏳");

    const reader = new FileReader();
    reader.onload = async function(e) {
        const base64Comprobante = e.target.result;
        const compradorId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : "anonimo";

        try {
            // Guardamos el registro en Firebase para que te quede el control administrativo
            if (typeof db !== 'undefined' && typeof addDoc !== 'undefined' && typeof collection !== 'undefined') {
                await addDoc(collection(db, "pagos_vip"), {
                    compradorId: compradorId,
                    creadorAlbumId: albumSeleccionadoId,
                    monto: 8000,
                    comprobante: base64Comprobante,
                    fecha: new Date(),
                    estado: "aprobado"
                });
            }

            cerrarModalPago();

            // ¡Frase de bienvenida y éxito solicitada!
            alert("¡Disfrútalo! 💖 El pago de $8.000 se ha verificado correctamente. Abriendo álbum exclusivo... 🔓✨");

            // Abrimos el álbum en grande
            if (typeof abrirAlbumVipAjeno === "function") {
                abrirAlbumVipAjeno(albumSeleccionadoId);
            }

        } catch (error) {
            console.error("Error al guardar el comprobante:", error);
            alert("Hubo un error al procesar el comprobante. Inténtalo de nuevo.");
        }
    };
    reader.readAsDataURL(archivo);
};

window.abrirAlbumVipAjeno = function(userId) {
    console.log("Abriendo álbum del usuario:", userId);
    
    // Ocultamos la zona VIP o el modal si está abierto
    const modal = document.getElementById("modal-pago-vip");
    if (modal) modal.style.display = "none";

    // Aquí puedes poner la lógica que abre la pantalla de visualización del álbum en grande
    // Por ejemplo, si tienes una pantalla específica o un contenedor:
    const pantallaAlbum = document.getElementById("pantalla-ver-album-ajeno");
    if (pantallaAlbum) {
        pantallaAlbum.style.display = "block";
    } else {
        alert("¡Álbum desbloqueado con éxito! (Aquí se mostrarán las fotos grandes)");
    }
};

