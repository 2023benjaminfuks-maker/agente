// script.js

const zonaDeChat = document.getElementById('zona-de-chat');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');

let isWaiting = false;
const TIMEOUT_MS = 25000;
const COOLDOWN_MS = 2000;

// Sesión e historial persistente en el navegador
let sessionId = localStorage.getItem('med_session_id');
if (!sessionId) {
  sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  localStorage.setItem('med_session_id', sessionId);
}

let historialChat = [];
try {
  const guardado = localStorage.getItem('med_historial');
  if (guardado) historialChat = JSON.parse(guardado);
} catch (e) {
  historialChat = [];
}

function guardarEnHistorial(rol, texto) {
  historialChat.push(`${rol}: ${texto}`);
  if (historialChat.length > 10) {
    historialChat = historialChat.slice(-10);
  }
  try {
    localStorage.setItem('med_historial', JSON.stringify(historialChat));
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  chatForm.addEventListener('submit', manejarEnvioMensaje);
  
  userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  });
});

async function manejarEnvioMensaje(e) {
  e.preventDefault();

  const mensajeTexto = userInput.value.trim();
  if (!mensajeTexto || isWaiting) return;

  agregarMensajeAlChat('usuario', mensajeTexto, '👤');
  userInput.value = '';
  bloquearControles(true);

  const idCargando = agregarMensajeAlChat('sistema', 'El agente está consultando...', '⏳');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: sessionId,
        mensaje: mensajeTexto,
        fecha: new Date().toLocaleString('es-AR'),
        historial: historialChat.join(' | ')
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    removerMensaje(idCargando);

    if (!response.ok) {
      throw new Error(`Error en el servidor (${response.status})`);
    }

    const data = await response.json();
    const respuestaAgente = data.respuesta || "No se recibió respuesta del asistente.";

    guardarEnHistorial('Usuario', mensajeTexto);
    guardarEnHistorial('Asistente', respuestaAgente);

    agregarMensajeAlChat('agente', respuestaAgente, '🩺');

  } catch (error) {
    clearTimeout(timeoutId);
    removerMensaje(idCargando);

    let mensajeError = "Ocurrió un error al procesar tu consulta. Intentalo de nuevo.";
    if (error.name === 'AbortError') {
      mensajeError = "La consulta tardó demasiado tiempo en responder. Intentá nuevamente.";
    }

    agregarMensajeAlChat('error', mensajeError, '⚠️');
  } finally {
    setTimeout(() => {
      bloquearControles(false);
    }, COOLDOWN_MS);
  }
}

function agregarMensajeAlChat(tipo, texto, icono) {
  const mensajeDiv = document.createElement('div');
  const mensajeId = 'msg-' + Date.now();
  mensajeDiv.id = mensajeId;
  mensajeDiv.classList.add('mensaje', tipo);

  mensajeDiv.innerHTML = `
    <div class="avatar">${icono}</div>
    <div class="burbuja">${escaparHTML(texto)}</div>
  `;

  zonaDeChat.appendChild(mensajeDiv);
  hacerScrollAlFinal();
  return mensajeId;
}

function removerMensaje(id) {
  const elemento = document.getElementById(id);
  if (elemento) elemento.remove();
}

function bloquearControles(bloquear) {
  isWaiting = bloquear;
  sendButton.disabled = bloquear;
  userInput.disabled = bloquear;
  if (!bloquear) userInput.focus();
}

function hacerScrollAlFinal() {
  zonaDeChat.scrollTop = zonaDeChat.scrollHeight;
}

function escaparHTML(texto) {
  const div = document.createElement('div');
  div.innerText = texto;
  return div.innerHTML.replace(/\n/g, '<br>');
}
