// 1. IMPORTACIONES: La conexión a los servidores de Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, setDoc, query, where, getDocs, doc, getDoc,updateDoc, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
// Define tu UID de administrador aquí
const ADMIN_UID = "jsSfnqBsscX7U1FEDbttD2vgw8P2"; 

function esAdministrador() {
    return auth.currentUser && auth.currentUser.uid === ADMIN_UID;
}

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
// 5. REGISTRO DE NUEVOS USUARIOS (CORREGIDO)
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

    // 🛑 BLOQUEO INMEDIATO: Evita múltiples clicks y la creación duplicada de usuarios
    btnRegister.disabled = true;
    btnRegister.style.opacity = "0.6";
    btnRegister.innerText = "Registrando...";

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
    } finally {
        // 🔓 RESTAURAR BOTÓN: Habilitar de nuevo el botón pase lo que pase (éxito o error)
        btnRegister.disabled = false;
        btnRegister.style.opacity = "1";
        btnRegister.innerText = "Registrarme";
    }
});

// ==========================================
// 6. INICIO DE SESIÓN (LOGIN) - MODIFICADO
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
        let tienePerfilCreado = false;

        if (userDocSnap.exists()) {
            const datosUser = userDocSnap.data();
            nombreUsuario = datosUser.nombre || "Usuario";
            
            // 🌟 VALIDACIÓN CLAVE: Verificamos si ya guardó su nombre y al menos una foto o edad
            if (datosUser.nombre && (datosUser.fotoPerfil || datosUser.foto)) {
                tienePerfilCreado = true;
            }
        }

        console.log("Usuario logueado con éxito:", user.uid);

        // 2. CONDICIONAL DE REDIRECCIÓN INTELIGENTE
        if (!tienePerfilCreado) {
            // 🛑 SI NO TIENE PERFIL: Lo mandamos directo a crear su perfil y ocultamos la app principal
            alert("¡Bienvenido! Por favor completá tu perfil para comenzar a descubrir personas. 🍷");
            
            // Ocultamos el login y el home
            document.getElementById('login-container').style.display = "none";
            const homeContainer = document.getElementById("home-container");
            if (homeContainer) homeContainer.style.display = "none";
            
            // Ocultamos la barra de navegación inferior para que no haga trampa
            const barraNav = document.querySelector('.navbar-inferior');
            if (barraNav) barraNav.style.display = 'none';

            // Abrimos la pantalla de perfil para que carguen sus datos
            if (typeof irAPantallaPerfil === "function") {
                irAPantallaPerfil();
            } else {
                irAPantalla("pantalla-perfil", "");
            }

        } else {
            // ✅ SI YA TIENE PERFIL: Entra normal al Home / Descubrir
            mostrarBienvenida(`¡Bienvenido de vuelta a MendoCita, <strong>${nombreUsuario}</strong>! 🍷✨`);
            
            cargarBandejaDeEntrada(); 
            
            const homeContainer = document.getElementById("home-container");
            if (homeContainer) {
                homeContainer.classList.remove("hidden");
                homeContainer.style.display = "block";    
            }

            document.querySelector('.navbar-inferior').style.display = 'flex';

            mostrarPantallaPrincipal(nombreUsuario);
            cargarPerfilesDeFirestore();
            cargarLikesRecibidos();
        }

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
        userDisplayName.textContent = nombreUsuario || "Usuario";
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

// --- LÓGICA PARA CARGAR PERFILES DE MENDOCITA Y EL CARRUSEL DE 6 FOTOS ---
let fotosUsuarioActual = [];
let indiceFotoActual = 0;

function actualizarContadorFotos() {
    const counterBadge = document.getElementById('photo-counter-badge');
    if (!counterBadge) return;

    if (fotosUsuarioActual.length > 1) {
        counterBadge.innerText = `${indiceFotoActual + 1}/${fotosUsuarioActual.length}`;
        counterBadge.style.display = 'block';
    } else {
        counterBadge.style.display = 'none';
    }
}

function mostrarSiguienteFoto() {
    console.log("🔍 Array de fotos actual:", fotosUsuarioActual);
    console.log("🔢 Índice antes de sumar:", indiceFotoActual);

    if (fotosUsuarioActual.length === 0) return;
    
    indiceFotoActual = (indiceFotoActual + 1) % fotosUsuarioActual.length;
    
    console.log("🔢 Índice nuevo:", indiceFotoActual);
    console.log("🖼️ URL de la foto a mostrar:", fotosUsuarioActual[indiceFotoActual]);

    const fotoElem = document.getElementById('profile-img');
    if (fotoElem) {
        fotoElem.src = fotosUsuarioActual[indiceFotoActual];
    }
    
    // Actualizamos el número en el contador (ej: 2/6)
    actualizarContadorFotos();
}


function renderizarPerfil() {
    if (listaPerfiles.length === 0) return;

    const datos = listaPerfiles[perfilActualIndex];

    const fotoElem = document.getElementById('profile-img');
    const nombreElem = document.getElementById('profile-name');
    const localidadElem = document.getElementById('profile-localidad'); 
    const bioElem = document.getElementById('profile-bio');

    // 1. Recopilamos las 6 fotos posibles (ya sea del array 'fotos' o de los campos individuales)
    if (datos.fotos && Array.isArray(datos.fotos)) {
        fotosUsuarioActual = datos.fotos.filter(f => f && f.trim() !== "");
    } else {
        // Compatibilidad por si algún perfil viejo usa campos separados
        fotosUsuarioActual = [
            datos.fotoPerfil || datos.foto,
            datos.foto2,
            datos.foto3,
            datos.foto4,
            datos.foto5,
            datos.foto6
        ].filter(f => f && f.trim() !== "");
    }

    if (fotosUsuarioActual.length === 0) fotosUsuarioActual.push('default-avatar.png');
    indiceFotoActual = 0;

    // 2. Pintamos los datos en pantalla
  
if (nombreElem) {
    let insigniaVerificado = datos.verificado === true ? ` <span style="color: #0095f6; font-size: 1em;" title="Verificado">✔</span>` : '';
    nombreElem.innerHTML = `${datos.nombre || 'Anónimo'}, ${datos.edad || ''}${insigniaVerificado}`;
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
        
        fotoElem.onclick = function(e) {
            e.stopPropagation();
            console.log("📸 ¡Foto tocada! Cambiando de foto...");
            mostrarSiguienteFoto();
        };
    }


    // 3. Actualizamos el contador visual arriba a la izquierda
    actualizarContadorFotos();

    const badgeVipTarjeta = document.getElementById("card-vip-badge");
    if (badgeVipTarjeta) {
        if (datos.tieneVip) {
            badgeVipTarjeta.style.display = "block";
            badgeVipTarjeta.onclick = () => {
              intentarAbrirAlbumVip(datos.id);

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

        const miUidActual = auth.currentUser ? auth.currentUser.uid : null;
        
        // 🚀 OBTENEMOS LOS MATCHES GUARDADOS EN EL CELULAR
        const matchesHechos = JSON.parse(localStorage.getItem("misMatchesLocales") || "[]");

        querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            
            // 1. Si es tu propio usuario, fuera
            if (miUidActual && docSnap.id === miUidActual) {
                return;
            }

            // 2. Si no tiene nombre, fuera
            if (!data.nombre) {
                return;
            }

            // Validamos que tenga al menos una foto en cualquiera de sus formas posibles
            const tieneAlgunaFoto = data.fotoPerfil || data.foto || (data.fotos && data.fotos.length > 0);
            if (!tieneAlgunaFoto) {
                return;
            }

            // 3. 🚀 SI YA HICISTE MATCH CON ESTE ID, ¡NO LO MUESTRAS EN DESCUBRIR!
            if (matchesHechos.includes(docSnap.id)) {
                return;
            }

            // Si pasa todo, se agrega a la lista de descubrimientos
            listaPerfiles.push({
                id: docSnap.id,
                ...data,
                nombre: data.nombre,
                edad: data.edad || "",
                localidad: data.localidad || "Mendoza",
                descripcion: data.bio || "",
                foto: data.fotoPerfil || data.foto || (data.fotos ? data.fotos[0] : ""),
                fotos: data.fotos || [data.fotoPerfil || data.foto || ""],
                tieneVip: data.tieneVip || false,
                verificado: data.verificado || false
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

async function mostrarPantallaMatch(perfilMatch) {
    if (navigator.vibrate) navigator.vibrate([150, 100, 150]);
    perfilMatchActivo = perfilMatch;

    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;
    
    if (miUsuarioId && perfilMatch.id) {
        // 1. Creamos un ID único combinando los UIDs en orden alfabético
        const idChatMatch = miUsuarioId < perfilMatch.id 
            ? `${miUsuarioId}_${perfilMatch.id}` 
            : `${perfilMatch.id}_${miUsuarioId}`;

        // 🚀 Guardamos el match localmente para ocultarlo de Descubrir
        let matchesHechos = JSON.parse(localStorage.getItem("misMatchesLocales") || "[]");
        if (!matchesHechos.includes(perfilMatch.id)) {
            matchesHechos.push(perfilMatch.id);
            localStorage.setItem("misMatchesLocales", JSON.stringify(matchesHechos));
        }

        // 2. Verificamos si el chat ya existe para no pisar el último mensaje
        const chatRef = doc(db, "chats", idChatMatch);
        const chatSnap = await getDoc(chatRef);

        let datosChat = {
            participantes: [miUsuarioId, perfilMatch.id],
            creadoEn: serverTimestamp(),
            nombreOtroUsuario: perfilMatch.nombre || "Usuario",
            fotoOtroUsuario: perfilMatch.fotoPerfil || ""
        };

        // 🌟 SOLO si el chat NO existe, le asignamos el mensaje de match inicial
        if (!chatSnap.exists()) {
            datosChat.ultimoMensaje = "¡Hicieron match! Comiencen a hablar. 🍷";
            await setDoc(chatRef, datosChat);
        } else {
            // Si ya existe, solo actualizamos datos básicos sin pisar el último mensaje real
            await setDoc(chatRef, datosChat, { merge: true });
        }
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

    // 4. Mostramos la pantalla visual de Match en el HTML
    const pantallaMatch = document.getElementById("pantalla-match");
    if (pantallaMatch) {
        pantallaMatch.style.display = "flex";

        // 🌟 ASIGNAR LAS FOTOS A LOS ELEMENTOS CORRECTOS DEL HTML
        const imgMiPerfil = document.getElementById("mi-foto-match");
        const imgOtroPerfil = document.getElementById("match-perfil-img");

        if (imgMiPerfil) {
            imgMiPerfil.src = miFotoReal;
        }
        if (imgOtroPerfil) {
            imgOtroPerfil.src = perfilMatch.fotoPerfil || "https://via.placeholder.com/150";
        }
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



// ==========================================
//   SISTEMA DE CHAT EN TIEMPO REAL (FIREBASE)
// =========================================


let chatEscuchador = null; 
let idChatActivo = null;   
let perfilDestinoActivo = null; 

async function abrirChat(perfilMatch) {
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
      const chatRef = doc(db, "chats", idChatActivo); // 👈 Corregido aquí
      const chatSnap = await getDoc(chatRef);

      let datosChat = {
          participantes: [miUsuarioId, perfilMatch.id],
          creadoEn: serverTimestamp(),
          nombreOtroUsuario: perfilMatch.nombre || "Usuario",
          fotoOtroUsuario: perfilMatch.fotoPerfil || ""
      };

      if (!chatSnap.exists()) {
          datosChat.ultimoMensaje = "¡Hicieron match! Comiencen a hablar. 🍷";
          await setDoc(chatRef, datosChat);
      } else {
          await setDoc(chatRef, datosChat, { merge: true });
      }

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
function irAPantalla(pantallaId, botonActivoId) 
{window.history.pushState({ pantalla: pantallaId }, "");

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
    "pantalla-perfil-estado",
    "modal-visor-foto"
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
  cargarLikesRecibidos(); // 👈 Y también aquí para actualizar los likes al entrar a mensajes
};

document.getElementById("nav-vip").onclick = () => {
    // 1. Ocultar todas las pantallas de la app
    document.querySelectorAll(".pantalla").forEach(p => p.style.display = "none");

    // 2. Buscar o crear la pantalla de "Próximamente"
    let pantallaVip = document.getElementById("pantalla-lista-vip");
    
    if (!pantallaVip) {
        pantallaVip = document.createElement("div");
        pantallaVip.id = "pantalla-lista-vip";
        pantallaVip.className = "pantalla";
        document.body.appendChild(pantallaVip);
    }

    // 3. Mostrar el mensaje limpio y elegante de Próximamente
    pantallaVip.style.display = "flex";
    pantallaVip.style.flexDirection = "column";
    pantallaVip.style.alignItems = "center";
    pantallaVip.style.justifyContent = "center";
    pantallaVip.style.height = "calc(100vh - 70px)"; // 🌟 Ocupa justo el espacio sin tapar la barra inferior
    pantallaVip.style.backgroundColor = "#2d121e"; // 🌟 Mismo tono oscuro elegante que se ve en la captura
    pantallaVip.style.textAlign = "center";
    pantallaVip.style.padding = "20px";
    
    pantallaVip.innerHTML = `
        <span style="font-size: 55px; margin-bottom: 15px;">💎</span>
        <h2 style="color: #d1496d; font-size: 26px; margin-bottom: 10px;">Zona VIP</h2>
        <p style="color: #dcdcdc; max-width: 300px; line-height: 1.6; font-size: 15px;">
            Estamos preparando sorpresas y beneficios exclusivos para la comunidad local. ¡Muy pronto disponible! 🍷
        </p>
    `;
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
    let totalNoLeidos = 0; // 👈 1. Inicializamos el contador aquí

    for (const docSnap of snapshot.docs) {
        const chatData = docSnap.data();

        if (!chatData.participantes || !Array.isArray(chatData.participantes))
            continue;
        if (!chatData.participantes.includes(miUsuarioId)) 
            continue;

        // 👈 2. Sumamos si el chat tiene mensajes no leídos para ti y no los mandaste tú
        if (chatData.noLeido && chatData.ultimoRemitente !== miUsuarioId) {
            totalNoLeidos++;
        }
      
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

        // 🌟 Verificamos si hay mensajes nuevos para resaltar en negrita
        const esNoLeido = chatData.noLeido && chatData.ultimoRemitente !== miUsuarioId;

        const previewTexto = chatData.ultimoMensaje || "Toca para hablar...";

        tarjetaChat.innerHTML = `
            <img src="${fotoPerfil}" class="chat-item-foto" onerror="this.src='https://cdn-icons-png.flaticon.com/512/3135/3135715.png';">
            <div class="chat-item-info">
                <span class="chat-item-nombre" style="${esNoLeido ? 'font-weight: bold; color: #000;' : ''}">${nombrePerfil}</span>
                <span class="chat-item-preview" style="${esNoLeido ? 'font-weight: bold; color: #333;' : ''}">${previewTexto}</span>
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
     // 🌟 3. ACTUALIZAMOS EL CÍRCULO ROJO DEL MENÚ INFERIOR 🌟
    const badge = document.getElementById("badge-mensajes-no-leidos");
    if (badge) {
        if (totalNoLeidos > 0) {
            badge.innerText = totalNoLeidos;
            badge.style.display = "inline-block";
        } else {
            badge.style.display = "none";
        }
    }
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
         
        // CORREGIDO: Oculta la pantalla correcta de la bandeja
document.getElementById('pantalla-chat-final').style.display = 'none';

        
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
    // 🌟 CORRECCIÓN CRÍTICA: Apagamos el escuchador del chat anterior antes de abrir el nuevo
    if (chatBandejaEscuchador) {
        chatBandejaEscuchador(); 
        chatBandejaEscuchador = null;
    }

    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;
    if (chatId && miUsuarioId) {
        const chatRef = doc(db, "chats", chatId);
        setDoc(chatRef, {
            noLeido: false,
            ultimoRemitenteLeido: miUsuarioId
        }, { merge: true }).catch(err => console.error(err));
    }

    const mensajesRef = collection(db, "chats", chatId, "mensajes");
    const q = query(mensajesRef, orderBy("fecha", "asc"));

    // 🌟 Guardamos la función de desuscripción en la variable global
    chatBandejaEscuchador = onSnapshot(q, (snapshot) => {
        const contenedor = document.getElementById("chat-mensajes-container");
        if (!contenedor) return;
        // ... (el resto de tu renderizado con DocumentFragment sigue igual de excelente)
        contenedor.innerHTML = "";
        const usuarioActualId = auth.currentUser ? auth.currentUser.uid : null;
        
        // Creamos un DocumentFragment para mejorar el rendimiento de renderizado
        const fragment = document.createDocumentFragment();

        snapshot.forEach((docSnap) => {
            const datos = docSnap.data();
            const esMio = datos.remitenteId === usuarioActualId;

            const globo = document.createElement("div");
            globo.classList.add("mensaje", esMio ? "enviado" : "recibido");
            globo.innerText = datos.texto || "";

            fragment.appendChild(globo);
        });

        contenedor.appendChild(fragment);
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
        // 1. Guardamos el mensaje en la subcolección
        const mensajesRef = collection(db, "chats", idChatBandejaActivo, "mensajes");
        await addDoc(mensajesRef, {
            remitenteId: miUsuarioId,
            texto: texto,
            fecha: serverTimestamp()
        });

        // 2. 🌟 ACTUALIZAMOS EL CHAT PRINCIPAL CON EL ÚLTIMO MENSAJE REAL 🌟
        const chatRef = doc(db, "chats", idChatBandejaActivo);
        await setDoc(chatRef, {
            ultimoMensaje: texto,
            ultimoRemitente: miUsuarioId,
            noLeido: true,
            actualizadoEn: serverTimestamp()
        }, { merge: true });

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


function dispararSubidaFoto(numeroSlot) {
    slotActual = numeroSlot;
    document.getElementById("input-file-oculto").click();
}

document.getElementById("input-file-oculto").addEventListener("change", async function(e) {
    const archivo = e.target.files[0];
    console.log("📁 Archivo detectado:", archivo);
    console.log("🎯 Slot seleccionado actual:", window.slotActual);

    if (archivo && window.slotActual) {
        try {
            console.log("⏳ Comprimiendo imagen de perfil...");
            const base64Comprimido = await window.comprimirImagenParaPerfil(archivo, 0.5, 700);

            const imgElement = document.getElementById(`img-perfil-${window.slotActual}`);
            console.log("🔍 Buscando elemento de imagen:", `img-perfil-${window.slotActual}`, imgElement);

            if (imgElement) {
                // 1. Pintamos la foto comprimida
                imgElement.src = base64Comprimido;
                imgElement.style.display = "block";
                
                // 🌟 CORRECCIÓN CLAVE: Le damos superpoderes a la foto. 
                // Si la vuelven a tocar, dispara de nuevo la subida para ese mismo número de slot.
                const slotFijo = window.slotActual; // Guardamos el número en memoria
                imgElement.onclick = function(event) {
                    event.stopPropagation(); // Evita interferencias visuales
                    window.dispararSubidaFoto(slotFijo);
                };

                console.log(`✨ ¡Foto del slot ${slotFijo} actualizada e interactiva!`);
            }

            e.target.value = ""; // Limpiamos el input para que deje subir la misma foto si quiere
        } catch (error) {
            console.error("❌ Error al comprimir la imagen de perfil:", error);
        }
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
    
    // 🌟 DETECTOR DE GÉNERO INTEGRADO Y BLINDADO
    let generoFinal = "mujer"; // Valor base por defecto
    
    // 1. Intentamos buscar cuál de los dos botones quedó seleccionado visualmente con el fondo Malbec
    const botonesGenero = document.querySelectorAll('.btn-genero');
    let botonActivoDetectado = false; // 👈 Cambiado: Todo junto aquí
    
    botonesGenero.forEach(btn => {
        const bg = btn.style.background || "";
        if (bg.toUpperCase().includes("8B264E") || btn.classList.contains("activo")) {
            const attr = btn.getAttribute('data-genero');
            if (attr) {
                generoFinal = attr.toLowerCase().trim();
                botonActivoDetectado = true; // 👈 Cambiado: Todo junto aquí
            }
        }
    });

    // 2. Plan B: Si no se detectó ningún botón activo por estilo, usamos la variable de memoria
    if (!botonActivoDetectado && window.generoSeleccionadoPerfil) { // 👈 Cambiado: Todo junto aquí
        generoFinal = window.generoSeleccionadoPerfil.toLowerCase().trim();
    }


    const fotosArray = [];
    for (let i = 1; i <= 6; i++) {
        const imgSlot = document.getElementById(`img-perfil-${i}`);
        if (imgSlot && imgSlot.src && imgSlot.src.trim() !== "" && !imgSlot.src.includes("default")) {
            fotosArray.push(imgSlot.src);
        }
    }

    if (fotosArray.length === 0) {
        alert("Por favor sube al menos una foto de perfil. 🍷");
        return;
    }

    const fotoUrl = fotosArray[0];

    if (!nombre || !edad || !localidad) {
        alert("Por favor completa al menos tu nombre, edad y localidad. 🍷");
        return;
    }

        try {
        // Guardamos todo de un solo viaje a Firestore
        await setDoc(doc(db, "usuarios", usuarioActual.uid), {
            nombre: nombre,
            edad: Number(edad),
            localidad: localidad,
            bio: bio,
            genero: generoFinal,      
            fotoPerfil: fotoUrl,     
            fotos: fotosArray,        
            email: usuarioActual.email,
            actualizadoEn: new Date()
        }, { merge: true });

        console.log("Perfil y género guardados en Firestore con éxito:", generoFinal);
        
        // 🌟 CÓDIGO CORREGIDO PARA MOSTRAR EL HOME CORRECTAMENTE:
        alert("¡Perfil guardado con éxito y listo para Descubrir! 🔥");
        
        // 1. Buscamos el contenedor principal de Descubrir y le quitamos la clase ocultadora
        const homeContainer = document.getElementById("home-container");
        if (homeContainer) {
            homeContainer.classList.remove("hidden");
            homeContainer.style.display = "block";    
        }
        
        // 2. Mostramos la barra de navegación inferior
        const barraNav = document.querySelector('.navbar-inferior');
        if (barraNav) {
            barraNav.style.display = 'flex';
        }
        
        // 3. Cargamos los perfiles y activamos el botón de descubrir en el menú
        cargarPerfilesDeFirestore();
        
        if (typeof irAPantalla === "function") {
            irAPantalla("home-container", "nav-descubrir");
        }


    } catch (error) {  
        console.error("Error al guardar el perfil: ", error);
        alert("Hubo un error al guardar los cambios. Inténtalo de nuevo.");
    }
} // 👈 ESTA LLAVE ES LA QUE FALTA PARA CERRAR Window.guardarPerfil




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


window.guardarDatosCobro = async function() {
    const userId = auth.currentUser ? auth.currentUser.uid : null;
    if (!userId) return;

    const alias = document.getElementById("input-alias-cbu").value.trim();
    const titular = document.getElementById("input-titular").value.trim();

    if (!alias || !titular) {
        alert("Por favor completa tu Alias/CBU y el nombre del titular.");
        return;
    }

    try {
        const docRef = doc(db, "albumes_vip", userId);
        await updateDoc(docRef, {
            aliasCobro: alias,
            titularCobro: titular,
            actualizadoEn: serverTimestamp()
        });
        alert("¡Datos de cobro guardados correctamente! 💾");
    } catch (error) {
        console.error("Error al guardar datos de cobro:", error);
        alert("Hubo un error al guardar los datos.");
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
        // 🚀 0. Buscamos los datos REALES y frescos del usuario logueado en la colección "usuarios"
        const userDocRef = doc(db, "usuarios", userId);
        const userSnap = await getDoc(userDocRef);
        
        let nombreReal = "Usuario";
        let edadReal = "";
        let localidadReal = "Mendoza";

        if (userSnap.exists()) {
            const userData = userSnap.data();
            nombreReal = userData.nombre || "Usuario";
            edadReal = userData.edad || "";
            localidadReal = userData.localidad || "Mendoza";
        }

        // 1. Guardamos el álbum VIP usando los datos reales de la cuenta actual
        await setDoc(doc(db, "albumes_vip", userId), {
            userId: userId,
            archivos: archivosData,
            cantidadFotos: archivosData.length, // Para mostrar "VIP X FOTOS"
            nombre: nombreReal, 
            edad: edadReal,
            localidad: localidadReal,
            actualizadoEn: new Date()
        });

        console.log("-> Guardado en 'albumes_vip' exitoso con datos de:", nombreReal);

        // 2. Actualizamos el perfil principal del usuario indicando que ya es VIP
        await updateDoc(userDocRef, {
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
window.abrirBalanceRetiros = function() {
    console.log("-> Abriendo pantalla de balance y retiros...");
    
    // Ocultar todas las pantallas generales si es necesario
    const pantallaCrear = document.getElementById("pantalla-crear-album");
    if (pantallaCrear) pantallaCrear.style.display = "none";

    // Mostrar la pantalla de balance de forma segura
    const pantallaBalance = document.getElementById("pantalla-balance-retiros");
    if (pantallaBalance) {
        pantallaBalance.style.display = "flex"; // O "block" según uses
    } else {
        console.error("No se encontró el elemento 'pantalla-balance-retiros'");
    }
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
window.manejoBotonCrearObalance = async function() {
    console.log("-> Verificando estado VIP del usuario...");
    const userId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;
    
    if (!userId) {
        alert("Por favor inicia sesión para continuar.");
        return;
    }

    try {
        const docRef = doc(db, "albumes_vip", userId);
        const docSnap = await getDoc(docRef);

        // 1. Ocultar la pantalla de lista VIP usando su ID exacto del HTML
        const pantallaListaVip = document.getElementById("pantalla-lista-vip");
        if (pantallaListaVip) {
            pantallaListaVip.style.display = "none";
        }

        if (docSnap.exists()) {
            console.log("-> El usuario YA tiene álbum. Abriendo Balance...");
            const pantallaBalance = document.getElementById("pantalla-balance-retiros");
            if (pantallaBalance) {
                pantallaBalance.style.display = "flex";
            }
        } else {
            console.log("-> El usuario NO tiene álbum. Abriendo Creador...");
            const pantallaCrear = document.getElementById("pantalla-crear-album");
            if (pantallaCrear) {
                pantallaCrear.style.display = "block";
            }
        }
    } catch (error) {
        console.error("-> Error al verificar el álbum VIP:", error);
    }
};


window.volverAListaVipDesdeBalance = function() {
    console.log("-> Volviendo a la lista VIP...");
    
    // 1. Ocultar la pantalla de balance
    const pantallaBalance = document.getElementById("pantalla-balance-retiros");
    if (pantallaBalance) {
        pantallaBalance.style.display = "none";
    }

    // 2. Mostrar nuevamente la lista VIP
    const pantallaListaVip = document.getElementById("pantalla-lista-vip");
    if (pantallaListaVip) {
        pantallaListaVip.style.display = "block"; // O "flex" según lo que uses
    } else {
        console.error("No se encontró el elemento 'pantalla-lista-vip'");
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
                const slotNumero = index + 1;
                const imgElement = document.getElementById(`img-perfil-${slotNumero}`);
                
                if (imgElement && urlFoto) {
                    imgElement.src = urlFoto;
                    imgElement.style.display = "block"; // Asegura que se vea
                    
                    // 🌟 También blindamos los perfiles cargados desde la base de datos
                    imgElement.onclick = function(event) {
                        event.stopPropagation();
                        window.dispararSubidaFoto(slotNumero);
                    };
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

                // Guardamos en Firestore la foto, la seña y aplicamos la verificación automática + permisos VIP
                await updateDoc(doc(db, "usuarios", userId), {
                    fotoVerificacion: base64Foto,
                    señaExigida: señaAleatoria,
                    verificado: true,       // 👈 Se marca como verificado automáticamente
                    esVip: true,            // 👈 Se le otorga el permiso para el álbum VIP
                    solicitudVerificacionEnviada: new Date()
                });

                alert("¡Verificación exitosa! Ya tienes tu insignia verificada y acceso VIP habilitado. ✨🛡️");
                
                if (typeof abrirPantallaPerfilEstado === "function") {
                    abrirPantallaPerfilEstado();
                } else {
                    location.reload(); // Por si acaso recarga la vista para mostrar los cambios al instante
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

// 🔍 Función inteligente que verifica si debe mostrar el pago o dejar pasar al álbum
window.intentarAbrirAlbumVip = async function(userId) {
    albumSeleccionadoId = userId;
    const compradorId = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null;

    // Si es anónimo o no hay sesión, mostramos el modal directo por seguridad
    if (!compradorId) {
        mostrarModalPagoDirecto();
        return;
    }

    try {
        // 1. Consultamos la versión actual del álbum de la creadora en Firestore
        const creadoraDoc = await getDoc(doc(db, "usuarios", userId));
        const versionActualCreadora = (creadoraDoc.exists() && creadoraDoc.data().versionAlbum) ? creadoraDoc.data().versionAlbum : 1;

        // 2. Consultamos qué versión pagó este usuario
        const usuarioDoc = await getDoc(doc(db, "usuarios", compradorId));
        const datosUsuario = usuarioDoc.exists() ? usuarioDoc.data() : {};
        const albumesPagadosVersion = datosUsuario.albumesPagadosVersion || {};
        const versionPagadaPorUsuario = albumesPagadosVersion[userId] || 0;

        // 3. Comparamos las versiones
        if (versionPagadaPorUsuario >= versionActualCreadora) {
            // ✅ ¡Ya lo pagó y está al día! Abrimos el álbum directamente sin pedir pago
            console.log("Acceso concedido. Versión al día.");
            if (typeof abrirAlbumVipAjeno === "function") {
                abrirAlbumVipAjeno(userId);
            }
        } else {
            // ❌ No lo ha pagado o la creadora subió contenido nuevo -> Mostramos modal de pago
            console.log("Requiere pago o actualización de versión.");
            mostrarModalPagoDirecto();
        }

    } catch (error) {
    console.error("Error al verificar acceso VIP:", error);
    mostrarModalPagoDirecto(); // ✅ Llama al modal correcto sin el '5'
}

};

function mostrarModalPagoDirecto() {
    const modal = document.getElementById("modal-pago-vip");
    if (modal) {
        modal.style.display = "flex";
    }
}

window.cerrarModalPago = function() {
    const modal = document.getElementById("modal-pago-vip");
    if (modal) modal.style.display = "none";
};

window.abrirAlbumVipAjeno = async function(userId) {
    console.log("Abriendo álbum del usuario:", userId);
    
    // Ocultar modal de pago si estaba abierto
    const modalPago = document.getElementById("modal-pago-vip");
    if (modalPago) modalPago.style.display = "none";

    // Mostrar pantalla principal del álbum
    const pantallaAlbum = document.getElementById("pantalla-ver-album-ajeno");
    const contenedorGrid = document.getElementById("grid-fotos-vip-contenido");
    
    if (pantallaAlbum) pantallaAlbum.style.display = "block";
    if (contenedorGrid) contenedorGrid.innerHTML = "<p style='color: #aaa; text-align: center; grid-column: span 2;'>Cargando contenido exclusivo...</p>";

    try {
        // Consultamos los archivos VIP de la creadora en la colección "albumes_vip"
        // (Nota: Asegúrate de que el documento en "albumes_vip" tenga como ID el UID del usuario, o lo buscamos por el campo userId)
        const q = query(collection(db, "albumes_vip"), where("userId", "==", userId));
        const querySnapshot = await getDocs(q);

        let archivos = [];
        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.archivos) {
                archivos = data.archivos;
            }
        });

        if (archivos.length === 0 && contenedorGrid) {
            contenedorGrid.innerHTML = "<p style='color: #aaa; text-align: center; grid-column: span 2;'>Este álbum aún no tiene fotos cargadas.</p>";
            return;
        }

        // Renderizamos las fotos con un toque elegante y bordes dorados
        let htmlFotos = "";
        archivos.forEach((archivo, index) => {
            const urlImg = archivo.contenido || archivo; // Soporta si guardas objeto o string directo
            htmlFotos += `
                <div onclick="abrirVisorFoto('${urlImg}')" style="aspect-ratio: 1/1; border-radius: 14px; overflow: hidden; background: #1a1a1a; border: 1.5px solid #ffd70055; cursor: pointer; position: relative;">
                    <img src="${urlImg}" style="width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s ease;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                </div>
            `;
        });

        if (contenedorGrid) {
            contenedorGrid.innerHTML = htmlFotos;
        }

    } catch (error) {
        console.error("Error al cargar las fotos del álbum VIP:", error);
        if (contenedorGrid) {
            contenedorGrid.innerHTML = "<p style='color: #ff4d4d; text-align: center; grid-column: span 2;'>Error al cargar el contenido.</p>";
        }
    }
};

// Funciones auxiliares para cerrar la vista y abrir la foto en grande
window.cerrarAlbumAjeno = function() {
    const pantallaAlbum = document.getElementById("pantalla-ver-album-ajeno");
    if (pantallaAlbum) pantallaAlbum.style.display = "none";
};

// Variable global para guardar la instancia de PinchZoom
let pzInstance = null;

window.abrirVisorFoto = function(url) {
    const visor = document.getElementById("modal-visor-foto");
    const imgElement = document.getElementById("imagen-en-visor");
    const containerElement = document.getElementById("contenedor-pinch-zoom");

    if (visor && imgElement) {
        // 1. Asignamos la fuente de la imagen
        imgElement.src = url;
        
        // 2. Mostramos el visor
        visor.style.display = "flex";

        // 3. 🚀 INICIALIZAMOS PINCHZOOM (Solo si no existe una instancia previa)
        // Esto habilita el zoom con dos dedos y el movimiento con uno
        if (pzInstance) {
            pzInstance.destroy(); // Limpiamos la instancia anterior si existe
        }
        
        // Configuramos PinchZoom para que trabaje sobre el contenedor de la imagen
        pzInstance = new PinchZoom(containerElement, {
             // Opcional: Ajusta el máximo zoom permitido (ej: 3x o 4x)
             maxZoom: 4, 
             // Opcional: Permite el doble toque para hacer zoom
             doubleTap: true 
        });
    }
};

// Asegúrate de destruir la instancia al cerrar para liberar memoria
window.cerrarVisorFoto = function() {
    const visor = document.getElementById("modal-visor-foto");
    if (visor) {
        visor.style.display = "none";
        
        // Destruimos la instancia de PinchZoom para limpiar
        if (pzInstance) {
             pzInstance.destroy();
             pzInstance = null;
        }
    }
};


// Ejecutar esto cuando el pago se confirme con éxito:
window.verificarPagoRealizado = async function() {
    if (!albumSeleccionadoId) {
        alert("Ocurrió un error al identificar el álbum.");
        return;
    }
    
    const compradorId = auth.currentUser ? auth.currentUser.uid : null;
    if (!compradorId) {
        alert("Debes iniciar sesión para desbloquear el contenido.");
        return;
    }

    try {
        // Obtenemos la versión actual de la creadora
        const creadoraDoc = await getDoc(doc(db, "usuarios", albumSeleccionadoId));
        const versionActual = creadoraDoc.exists() && creadoraDoc.data().versionAlbum ? creadoraDoc.data().versionAlbum : 1;

        // Guardamos en el perfil del usuario que pagó esta versión
        const userRef = doc(db, "usuarios", compradorId);
        await updateDoc(userRef, {
            [`albumesPagadosVersion.${albumSeleccionadoId}`]: versionActual
        });

        // Cerramos modal y abrimos el álbum
        cerrarModalPago();
        abrirAlbumVipAjeno(albumSeleccionadoId);
        alert("¡Pago verificado con éxito! Disfruta del contenido 💖");

    } catch (error) {
        console.error("Error al registrar el pago:", error);
        alert("Hubo un error al verificar el pago. Inténtalo de nuevo.");
    }
};



// Variable para el género propio
// Variable global para recordar qué botón se tocó visualmente
window.generoSeleccionadoPerfil = "mujer"; 

document.querySelectorAll('.btn-genero').forEach(btn => {
    btn.addEventListener('click', (e) => {
        // 1. Limpiamos los estilos de los dos botones
        document.querySelectorAll('.btn-genero').forEach(b => {
            b.style.background = '#fff';
            b.style.color = '#777';
            b.style.borderColor = '#ddd';
        });

        // 2. Pintamos de Malbec el botón que tocó el usuario
        btn.style.background = '#8B264E';
        btn.style.color = '#fff';
        btn.style.borderColor = '#8B264E';

        // 3. 🌟 CLAVE: Solo guardamos la opción en memoria para que la use la función de arriba
        window.generoSeleccionadoPerfil = btn.getAttribute('data-genero') || "mujer";
        console.log("Elección en memoria cambiada a:", window.generoSeleccionadoPerfil);
        
        // ❌ ¡AQUÍ YA NO VA EL TRY/CATCH CON EL UPDATE_DOC! Se borró para que no pise nada.
    });
});


let generoQueDeseaVer = "todos"; // Por defecto muestra todos



// Función para traer los perfiles 

// 1. Escuchar los clics en los botones de filtro
// 1. Escuchar los clics en los botones de filtro
// 1. Escuchar los clics en los botones de filtro (Modificado y blindado)
document.querySelectorAll('.btn-filtro-ver').forEach(btn => {
    btn.addEventListener('click', async (e) => {
        // Cambiar estilos visuales de los botones
        document.querySelectorAll('.btn-filtro-ver').forEach(b => {
            b.style.background = '#fff';
            b.style.color = '#777';
            b.style.borderColor = '#ddd';
        });

        btn.style.background = '#8B264E';
        btn.style.color = '#fff';
        btn.style.borderColor = '#8B264E';

        // 🌟 CLAVE: Leemos DIRECTO el data-ver. Si no existe, por defecto usa "todos"
        const valorBoton = btn.getAttribute('data-ver') || "todos";
        console.log("Filtro seguro seleccionado:", valorBoton);

        await filtrarYMostrarPerfiles(valorBoton);
    });
});

// 2. Función de filtrado modificada
async function filtrarYMostrarPerfiles(filtroGenero) {
    try {
        const btnLike = document.getElementById("btn-like");
        const btnDislike = document.getElementById("btn-dislike");
        if (btnLike) btnLike.style.display = "flex";
        if (btnDislike) btnDislike.style.display = "flex";

        const querySnapshot = await getDocs(collection(db, "usuarios"));
        listaPerfiles = [];

        const miUidActual = auth.currentUser ? auth.currentUser.uid : null;
        const matchesHechos = JSON.parse(localStorage.getItem("misMatchesLocales") || "[]");

        let filtroNormalizado = filtroGenero.toLowerCase().trim();
        console.log("🔍 Filtrando por:", filtroNormalizado);

        querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            
            // 1. Omitir filtros básicos de seguridad
            if (miUidActual && docSnap.id === miUidActual) return;
            if (!data.nombre) return;
            if (matchesHechos.includes(docSnap.id)) return;

            // 2. CORRECCIÓN DE FOTOS: Validar que realmente tenga imágenes válidas
            const tieneAlgunaFoto = data.fotoPerfil || data.foto || (data.fotos && data.fotos.length > 0);
            if (!tieneAlgunaFoto) return;

            // 3. CONTROL DE GÉNERO VACÍO: Si no está definido en Firestore, por defecto lo tratamos como cadena vacía
            const generoFirestore = (data.genero || "").toLowerCase().trim();

            // 4. LÓGICA DE FILTRADO INTELIGENTE
                        // 4. 🌟 LÓGICA DE FILTRADO INTELIGENTE (Flexibilidad total singular/plural)
            if (filtroNormalizado !== "todos") {
                // Verificamos si ambos términos se refieren a hombre o a mujer
                const esBusquedaHombre = filtroNormalizado.includes("hombre");
                const esPerfilHombre = generoFirestore.includes("hombre");

                const esBusquedaMujer = filtroNormalizado.includes("mujer");
                const esPerfilMujer = generoFirestore.includes("mujer");

                // Si buscamos hombre pero el perfil no es hombre, o si buscamos mujer y no es mujer, lo salteamos
                if ((esBusquedaHombre && !esPerfilHombre) || (esBusquedaMujer && !esPerfilMujer)) {
                    return; 
                }
                
                // Por seguridad: si viene vacío o no coincide con ninguno, lo descartamos
                if (!esPerfilHombre && !esPerfilMujer) {
                    return;
                }
            }


            // 5. CONSTRUCCIÓN DE OBJETO SEGURO (Mapeando arrays de fotos correctamente)
            let arrayFotosLimpio = [];
            if (data.fotos && Array.isArray(data.fotos)) {
                arrayFotosLimpio = data.fotos.filter(f => f && typeof f === 'string' && f.trim() !== "");
            }
            if (arrayFotosLimpio.length === 0) {
                const fotoUnica = data.fotoPerfil || data.foto || "";
                if (fotoUnica) arrayFotosLimpio.push(fotoUnica);
            }

            listaPerfiles.push({
                id: docSnap.id,
                ...data,
                nombre: data.nombre,
                edad: data.edad || "",
                localidad: data.localidad || "Mendoza",
                descripcion: data.bio || "",
                foto: arrayFotosLimpio[0] || "default-avatar.png", // Asegura un string simple para la portada
                fotos: arrayFotosLimpio, // Pasa el array limpio esperado por renderizarPerfil
                tieneVip: data.tieneVip || false,
                verificado: data.verificado || false
            });
        });

        console.log("✅ Tarjetas listas para mostrar:", listaPerfiles.length);

        // 6. RENDERIZADO EN PANTALLA
        if (listaPerfiles.length > 0) {
            perfilActualIndex = 0;
            renderizarPerfil();
        } else {
            const nombreElem = document.getElementById('profile-name');
            const localidadElem = document.getElementById('profile-localidad');
            const bioElem = document.getElementById('profile-bio');
            const fotoElem = document.getElementById('profile-img');

            if (nombreElem) nombreElem.innerText = "No hay perfiles disponibles 🍷";
            if (localidadElem) localidadElem.innerText = "";
            if (bioElem) bioElem.innerText = "Intenta cambiar el filtro de género en la barra superior.";
            if (fotoElem) fotoElem.style.display = "none";

            if (btnLike) btnLike.style.display = "none";
            if (btnDislike) btnDislike.style.display = "none";
        }
    } catch (error) {
        console.error("❌ Error crítico al filtrar perfiles: ", error);
    }
}



window.comprimirImagenParaPerfil = function(file, calidad = 0.5, anchoMax = 700) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let ancho = img.width;
                let alto = img.height;

                if (ancho > anchoMax) {
                    alto = Math.round((alto * anchoMax) / ancho);
                    ancho = anchoMax;
                }

                canvas.width = ancho;
                canvas.height = alto;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, ancho, alto);

                resolve(canvas.toDataURL('image/jpeg', calidad));
            };
        };
    });
};

function actualizarContadorMensajesNoLeidos(cantidad) {
    const badge = document.getElementById('badge-mensajes-no-leidos');
    if (!badge) return;

    if (cantidad > 0) {
        badge.innerText = cantidad;
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
 }
}
window.cargarLikesRecibidos = async function() {
    const miUid = auth.currentUser ? auth.currentUser.uid : null;
    if (!miUid) return;

    const goldContainer = document.getElementById('tinder-gold-container') || document.querySelector('.seccion-likes-recibidos');
    
    try {
        const q = query(
            collection(db, "interacciones"), 
            where("perfilId", "==", miUid), 
            where("tipo", "==", "like")
        );
        const querySnapshot = await getDocs(q);

        if (goldContainer) {
            let htmlLikes = ""; 
            const uidsYaProcesados = new Set();
            
            const chatsSnapshot = await getDocs(query(collection(db, "chats"), where("participantes", "array-contains", miUid)));
            const uidsConChat = new Set();
            chatsSnapshot.forEach(chatDoc => {
                const parts = chatDoc.data().participantes || [];
                parts.forEach(pId => {
                    if (pId !== miUid) uidsConChat.add(pId);
                });
            });

            for (const docSnap of querySnapshot.docs) {
                const dataLike = docSnap.data();
                const uidQueDioLike = dataLike.deUsuarioId;

                if (!uidQueDioLike || uidQueDioLike === miUid || uidsYaProcesados.has(uidQueDioLike) || uidsConChat.has(uidQueDioLike)) continue;
                
                uidsYaProcesados.add(uidQueDioLike);

                const userDoc = await getDoc(doc(db, "usuarios", uidQueDioLike));
                if (userDoc.exists()) {
                    const userData = userDoc.data();
                    const fotoPerfil = userData.fotoPerfil || "https://via.placeholder.com/150";
                    const nombreUser = userData.nombre || dataLike.nombre || "Usuario";
                    
                    htmlLikes += `
                        <div class="like-item-card" onclick="hacerMatchDesdeGold('${uidQueDioLike}', '${nombreUser}', '${fotoPerfil}')" style="display:inline-block; margin: 5px; text-align:center; cursor:pointer;">
                            <img src="${fotoPerfil}" style="width: 60px; height: 60px; border-radius: 50%; object-fit: cover; border: 2px solid #ff3b30;" />
                        </div>
                    `;
                }
            }
            
            if (htmlLikes !== "") {
                goldContainer.innerHTML = htmlLikes;
            } else {
                goldContainer.innerHTML = `<span style="font-size: 12px; color: #888;">No hay likes pendientes</span>`;
            }
        }
    } catch (error) {
        console.error("Error al cargar likes recibidos:", error);
    }
};

window.hacerMatchDesdeGold = async function(otroUsuarioId, nombreOtro, fotoOtro) {
    const miUsuarioId = auth.currentUser ? auth.currentUser.uid : null;
    if (!miUsuarioId || !otroUsuarioId) return;

    try {
        // 1. Registrar la interacción de Like para consolidar el Match
        await addDoc(collection(db, "interacciones"), {
            deUsuarioId: miUsuarioId,
            perfilId: otroUsuarioId,
            tipo: "like",
            fecha: new Date()
        });

        // 🌟 CORRECCIÓN CRÍTICA: Creamos el ID único estándar combinando los UIDs ordenados
        const chatIdEstandar = miUsuarioId < otroUsuarioId 
            ? `${miUsuarioId}_${otroUsuarioId}` 
            : `${otroUsuarioId}_${miUsuarioId}`;

        const chatRef = doc(db, "chats", chatIdEstandar);
        const chatSnap = await getDoc(chatRef);

        // Si el chat no existe con este ID exacto, lo creamos de forma segura sin IDs aleatorios
        if (!chatSnap.exists()) {
            await setDoc(chatRef, {
                participantes: [miUsuarioId, otroUsuarioId],
                ultimoMensaje: "¡Hicieron match! Comiencen a hablar. 🍷", // Unificado con tu app
                fechaUltimoMensaje: new Date(),
                noLeido: false, // Inicializa en false para que no dispare notificaciones falsas
                ultimoRemitente: miUsuarioId,
                nombreOtroUsuario: nombreOtro || "Usuario",
                fotoOtroUsuario: fotoOtro || ""
            });
        }

        // 2. Abrimos la pantalla del chat individual usando tu función estándar
        if (typeof abrirChatIndividual === 'function') {
            abrirChatIndividual(otroUsuarioId, nombreOtro, fotoOtro);
        }
        
        // 3. Refrescamos los componentes visuales
        cargarBandejaDeEntrada();
        cargarLikesRecibidos();

    } catch (error) {
        console.error("❌ Error al hacer match desde Gold de forma segura:", error);
    }
};

window.addEventListener("popstate", function(event) {
    const pantallaDestino = event.state && event.state.pantalla ? event.state.pantalla : "home-container";
    
    if (typeof irAPantalla === "function") {
        const el = document.getElementById(pantallaDestino);
        if (el) {
            const pantallas = ["login-container", "register-container", "home-container", "pantalla-bandeja", "pantalla-chat", "pantalla-chat-final", "pantalla-lista-vip", "pantalla-crear-album", "pantalla-balance-retiros", "pantalla-perfil", "pantalla-perfil-estado"];
            pantallas.forEach(id => {
                const elemento = document.getElementById(id);
                if (elemento) elemento.style.display = "none";
            });
            el.style.display = "block";
        }
    }
});
