// ATENCIÓN: Conectamos a tu Spring Boot (puerto 8080), no al server.js falso.
const API_URL = "http://localhost:8080/task"; 

// Usamos el usuario alumno de tu import.sql de Spring Boot
const USUARIO = "profe";
const PASSWORD = "1234";

// Generar token Basic Auth
const getAuthHeaders = () => {
    return {
        "Content-Type": "application/json",
        "Authorization": "Basic " + btoa(USUARIO + ":" + PASSWORD)
    };
};

// Capturar elementos del DOM
const btnRecargar = document.getElementById("btn-recargar");
const formTarea = document.getElementById("task-form");
const listaTareas = document.getElementById("lista-tareas");

// Asignar eventos
btnRecargar.addEventListener("click", cargarTareas);
formTarea.addEventListener("submit", crearTarea);

// Cargar tareas al abrir la página
document.addEventListener("DOMContentLoaded", cargarTareas);

// --- FUNCIONES ASÍNCRONAS ---

async function cargarTareas() {
    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error("Error al cargar tareas");

        const tareas = await response.json();
        renderizarTareas(tareas);
    } catch (error) {
        console.error("Error:", error);
        alert("No se pudo conectar con el servidor Spring Boot. Comprueba que está encendido.");
    }
}

async function crearTarea(evento) {
    evento.preventDefault(); // Evita que la página se recargue

    // Recoger datos del formulario
    const nuevaTarea = {
        title: document.getElementById("titulo").value,
        description: document.getElementById("descripcion").value,
        deadline: document.getElementById("fecha-limite").value, // Spring Boot espera formato datetime
        priority: document.getElementById("prioridad").value
    };

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(nuevaTarea)
        });

        if (!response.ok) throw new Error("Error al crear la tarea");

        // Limpiar formulario y recargar lista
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

        cargarTareas(); // Actualizar el DOM
    } catch (error) {
        console.error("Error:", error);
    }
}

// --- MANIPULACIÓN DEL DOM ---

function renderizarTareas(tareas) {
    listaTareas.innerHTML = ""; // Limpiar panel

    if(tareas.length === 0) {
        listaTareas.innerHTML = "<p style='color:#666;'>No tienes tareas pendientes.</p>";
        return;
    }

    tareas.forEach(tarea => {
        // Crear elemento HTML dinámicamente
        const divCard = document.createElement("div");
        divCard.className = "task-card";
        
        // Estilo según prioridad
        let colorBorde = "#118ab2"; // Baja
        let claseBadge = "badge-baja";
        
        if (tarea.priority === "MEDIA") {
            colorBorde = "#f77f00";
            claseBadge = "badge-media";
        } else if (tarea.priority === "ALTA") {
            colorBorde = "#ef476f";
            claseBadge = "badge-alta";
        }

        divCard.style.borderLeftColor = colorBorde;

        // Formatear fecha
        const fechaObj = new Date(tarea.deadline);
        const fechaFormateada = fechaObj.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });

        // Inyectar HTML interno
        divCard.innerHTML = `
            <h3>${tarea.title}</h3>
            <p>${tarea.description || "Sin descripción"}</p>
            <div class="task-meta">
                <span><i class="fa-regular fa-clock"></i> ${fechaFormateada}</span>
                <span class="task-badge ${claseBadge}">${tarea.priority}</span>
            </div>
        `;

        // Crear botón de eliminar de forma segura (DOM manipulation pura)
        const btnBorrar = document.createElement("button");
        btnBorrar.className = "btn-delete";
        btnBorrar.innerHTML = '<i class="fa-solid fa-trash"></i> Eliminar';
        btnBorrar.onclick = () => eliminarTarea(tarea.id);

        divCard.appendChild(btnBorrar);
        listaTareas.appendChild(divCard);
    });
}