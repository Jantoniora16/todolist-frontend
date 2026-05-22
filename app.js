// URL de la API REST en producción (Render)
const API_URL = "https://todolist-backend-ramosacevedo.onrender.com/task"; 

// --- ELEMENTOS DEL DOM ---
// Secciones
const sectionLogin = document.getElementById("login-section");
const appPrincipal = document.getElementById("app-principal");
const appHeader = document.getElementById("app-header");

// Login / Logout
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const btnLogout = document.getElementById("btn-logout");
const spanNombreUsuario = document.getElementById("nombre-usuario");

// Tareas
const btnRecargar = document.getElementById("btn-recargar");
const formTarea = document.getElementById("task-form");
const listaTareas = document.getElementById("lista-tareas");

// --- EVENT LISTENERS ---
loginForm.addEventListener("submit", iniciarSesion);
btnLogout.addEventListener("click", cerrarSesion);
btnRecargar.addEventListener("click", cargarTareas);
formTarea.addEventListener("submit", crearTarea);

// Comprobar si ya hay sesión al cargar la página
document.addEventListener("DOMContentLoaded", () => {
    const tokenGuardado = sessionStorage.getItem("authToken");
    if (tokenGuardado) {
        mostrarInterfazApp(sessionStorage.getItem("username"));
        cargarTareas();
    } else {
        mostrarInterfazLogin();
    }
});

// --- SEGURIDAD ---
// Recupera el token guardado en sesión
const getAuthHeaders = () => {
    return {
        "Content-Type": "application/json",
        "Authorization": "Basic " + sessionStorage.getItem("authToken")
    };
};

// --- GESTIÓN DE SESIÓN ---

async function iniciarSesion(evento) {
    evento.preventDefault();
    
    const user = document.getElementById("login-user").value;
    const pass = document.getElementById("login-pass").value;
    
    // Generar el token en Base64
    const token = btoa(user + ":" + pass);

    try {
        // Lanzamos una petición de prueba para verificar credenciales
        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Basic " + token
            }
        });

        if (response.status === 401) {
            loginError.style.display = "block"; // Credenciales malas
            return;
        }
        
        if (!response.ok) throw new Error("Error en el servidor");

        // Si es 200 OK, guardamos datos y entramos
        sessionStorage.setItem("authToken", token);
        sessionStorage.setItem("username", user);
        
        loginError.style.display = "none";
        loginForm.reset();
        
        mostrarInterfazApp(user);
        
        // Aprovechamos los datos que ya descargó para no hacer doble petición
        const tareas = await response.json();
        renderizarTareas(tareas);

    } catch (error) {
        console.error("Error:", error);
        alert("No se pudo conectar con el servidor. Comprueba tu conexión.");
    }
}

function cerrarSesion() {
    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("username");
    mostrarInterfazLogin();
    listaTareas.innerHTML = ""; // Limpiamos las tareas de la pantalla por seguridad
}

// --- CAMBIOS DE PANTALLA ---

function mostrarInterfazApp(username) {
    sectionLogin.style.display = "none";
    appHeader.style.display = "flex";
    appPrincipal.style.display = "block";
    spanNombreUsuario.innerHTML = `<i class="fa-solid fa-user"></i> Hola, <b>${username}</b>`;
}

function mostrarInterfazLogin() {
    sectionLogin.style.display = "flex";
    appHeader.style.display = "none";
    appPrincipal.style.display = "none";
}

// --- FUNCIONES CRUD TAREAS ---

async function cargarTareas() {
    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: getAuthHeaders()
        });

        if (response.status === 401) {
            // Si el servidor rechaza el token (ej. cambió la contraseña), cerramos sesión
            cerrarSesion();
            alert("Tu sesión ha expirado o las credenciales no son válidas.");
            return;
        }

        if (!response.ok) throw new Error("Error al cargar tareas");

        const tareas = await response.json();
        renderizarTareas(tareas);
    } catch (error) {
        console.error("Error:", error);
    }
}

async function crearTarea(evento) {
    evento.preventDefault(); 

    const nuevaTarea = {
        title: document.getElementById("titulo").value,
        description: document.getElementById("descripcion").value,
        deadline: document.getElementById("fecha-limite").value, 
        priority: document.getElementById("prioridad").value
    };

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(nuevaTarea)
        });

        if (!response.ok) throw new Error("Error al crear la tarea");

        formTarea.reset();
        cargarTareas();
    } catch (error) {
        console.error("Error:", error);
    }
}

async function eliminarTarea(id) {
    if(!confirm("¿Estás seguro de que quieres borrar esta tarea?")) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error("Error al borrar");

        cargarTareas(); 
    } catch (error) {
        console.error("Error:", error);
    }
}

// --- MANIPULACIÓN DEL DOM ---

function renderizarTareas(tareas) {
    listaTareas.innerHTML = ""; 

    if(tareas.length === 0) {
        listaTareas.innerHTML = "<p style='color:#666; text-align:center;'>No tienes tareas pendientes.</p>";
        return;
    }

    tareas.forEach(tarea => {
        const divCard = document.createElement("div");
        divCard.className = "task-card";
        
        let colorBorde = "#118ab2"; 
        let claseBadge = "badge-baja";
        
        if (tarea.priority === "MEDIA") {
            colorBorde = "#f77f00";
            claseBadge = "badge-media";
        } else if (tarea.priority === "ALTA") {
            colorBorde = "#ef476f";
            claseBadge = "badge-alta";
        }

        divCard.style.borderLeftColor = colorBorde;

        const fechaObj = new Date(tarea.deadline);
        const fechaFormateada = fechaObj.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });

        divCard.innerHTML = `
            <h3>${tarea.title}</h3>
            <p>${tarea.description || "Sin descripción"}</p>
            <div class="task-meta">
                <span><i class="fa-regular fa-clock"></i> ${fechaFormateada}</span>
                <span class="task-badge ${claseBadge}">${tarea.priority}</span>
            </div>
        `;

        const btnBorrar = document.createElement("button");
        btnBorrar.className = "btn-delete";
        btnBorrar.innerHTML = '<i class="fa-solid fa-trash"></i> Eliminar';
        btnBorrar.onclick = () => eliminarTarea(tarea.id);

        divCard.appendChild(btnBorrar);
        listaTareas.appendChild(divCard);
    });
}