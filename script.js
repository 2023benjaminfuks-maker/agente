const zonaDeChat = document.getElementById('zona-de-chat');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');
const charCounter = document.getElementById('char-counter');
const clearChatBtn = document.getElementById('clear-chat');

let isWaiting = false;
const TIMEOUT_MS = 25000;
const COOLDOWN_MS = 1500;
const MAX_CHARS = 500;

// Sesión e historial persistente en localStorage
let sessionId = localStorage.getItem('ia_session_id');
if (!sessionId) {
  sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  localStorage.setItem('ia_session_id', sessionId);
}

let historialChat = [];
try {
  const guardado = localStorage.getItem('ia_historial');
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
    localStorage.setItem('ia_historial', JSON.stringify(historialChat));
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  // Actualizar contador de caracteres (0 / 500)
  if (charCounter) {
    userInput.addEventListener('input', () => {
      const largo = userInput.value.length;
      charCounter.textContent = `${largo} / ${MAX_CHARS}`;
    });
  }

  // Enviar con Enter (Shift + Enter hace salto de línea)
  userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  });

  chatForm.addEventListener('submit', manejarEnvioMensaje);

  // Botón para limpiar conversación y reiniciar memoria
  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', () => {
      if (isWaiting) return;
      historialChat = [];
      localStorage.removeItem('ia_historial');
      sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
      localStorage.setItem('ia_session_id', sessionId);
      zonaDeChat.innerHTML = `
        <div class="mensaje agente">
          <div class="avatar">✨</div>
          <div class="burbuja">
            ¡Hola! Soy tu agente de ayuda. ¿En qué tarea o tema de estudio te gustaría trabajar hoy?
          </div>
        </div>
      `;
    });
  }
});

async function manejarEnvioMensaje(e) {
  e.preventDefault();

  const mensajeTexto = userInput.value.trim();
  if (!mensajeTexto || isWaiting) return;

  agregarMensajeAlChat('usuario', mensajeTexto, '👤');
  userInput.value = '';
  if (charCounter) charCounter.textContent = `0 / ${MAX_CHARS}`;
  bloquearControles(true);

  const idCargando = agregarMensajeAlChat('sistema', 'Pensando...', '⏳');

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
      throw new Error(`Error del servidor (${response.status})`);
    }

    const data = await response.json();
    const respuestaAgente = data.respuesta || "No se recibió respuesta del asistente.";

    guardarEnHistorial('Usuario', mensajeTexto);
    guardarEnHistorial('Asistente', respuestaAgente);

    agregarMensajeAlChat('agente', respuestaAgente, '✨');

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
