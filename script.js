<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Agente de Ayuda de IA</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>

  <main class="app-container">
    <header class="chat-header">
      <div class="header-info">
        <div class="header-avatar">✨</div>
        <div>
          <h1>Agente de Ayuda de IA</h1>
          <p>Tu asistente para tareas y estudios</p>
        </div>
      </div>
      <div class="header-actions">
        <span class="status-badge"><span class="dot"></span> En línea</span>
        <button type="button" id="clear-chat" class="btn-limpiar" title="Nueva conversación">Limpiar</button>
      </div>
    </header>

    <section class="zona-de-chat" id="zona-de-chat">
      <div class="mensaje agente">
        <div class="avatar">✨</div>
        <div class="burbuja">
          ¡Hola! Soy tu agente de ayuda. ¿En qué tarea o tema de estudio te gustaría trabajar hoy?
        </div>
      </div>
    </section>

    <section class="zona-de-escritura">
      <form id="chat-form">
        <textarea 
          id="user-input" 
          placeholder="Escribí tu mensaje acá..." 
          maxlength="500"
          rows="2" 
          required
        ></textarea>
        <div class="form-footer">
          <span id="char-counter">0 / 500</span>
          <button type="submit" id="send-button">Enviar</button>
        </div>
      </form>
    </section>
  </main>

  <script src="config.js"></script>
  <script src="script.js"></script>
</body>
</html>
