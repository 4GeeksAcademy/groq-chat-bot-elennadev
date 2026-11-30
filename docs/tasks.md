# TAREAS — Habla con la Máquina

Basado en [`docs/spec.md`](./spec.md) y [`docs/plan.md`](./plan.md).

## Cómo ejecutar estas tareas

- Las tareas se ejecutan todas seguidas, sin pedir confirmación entre una y otra.
- Orden estrictamente secuencial: no se empieza una tarea hasta que la anterior está terminada y su verificación ha pasado.
- Al terminar cada tarea, se marca como [x] en este archivo.
- Si una verificación falla, se corrige antes de continuar. Si no se puede resolver, se para y se explica el problema.
- No se hacen commits.

**Restricciones (spec §7):** Groq se llama solo con `fetch` nativo; las cabeceras `Authorization: Bearer <GROQ_API_KEY>` y `Content-Type: application/json` se escriben a mano; prohibidos SDKs (`groq-sdk`, `openai`) y envoltorios (`axios`, etc.); la API Key solo se lee de variables de entorno.

---

## Fase 1 — API Route: contrato completo y manejo de errores

- [ ] T1.1 Mensajes de error propios
  - Qué: definir los mensajes que ve el usuario y elegir uno según el caso; el error original se registra con `console.error` en el servidor y nunca se envía al cliente.
    - 401: "La clave de la API no es válida. Revisa la configuración."
    - 429: "Demasiadas peticiones. Espera unos segundos y vuelve a intentarlo."
    - 5xx: "El servicio de IA no está disponible ahora mismo. Inténtalo más tarde."
    - Fallo de red: "No se pudo conectar con el servicio. Comprueba tu conexión."
    - Otro (incluye body inválido, falta de `GROQ_API_KEY` y respuesta incompleta): "Ha ocurrido un error inesperado. Inténtalo de nuevo."
  - Archivo: `app/api/chat/route.ts`
  - Verificar: `npx tsc --noEmit` sin errores.

- [ ] T1.2 Body inválido → 400
  - Qué: envolver `request.json()` en `try/catch` y devolver `{ error }` con status `400` y el mensaje "Otro".
  - Archivo: `app/api/chat/route.ts`
  - Verificar: en Hoppscotch, `POST /api/chat` con body `hola` (texto, no JSON) → `400` y `{ "error": "Ha ocurrido un error inesperado. Inténtalo de nuevo." }`.

- [ ] T1.3 Fallo de red con Groq → 502
  - Qué: envolver el `fetch` a Groq en `try/catch`; si lanza (sin red, DNS, timeout), `console.error` del error original y devolver `502` con el mensaje de fallo de red.
  - Archivo: `app/api/chat/route.ts`
  - Verificar: con `npm run dev` arrancado, desconectar el Wi-Fi y enviar una petición válida desde Hoppscotch → `502` y `{ "error": "No se pudo conectar con el servicio. Comprueba tu conexión." }`; el error original sale en la terminal y el servidor no se cae. Reconectar el Wi-Fi después.

- [ ] T1.4 Groq no-2xx → status y mensaje propio
  - Qué: proteger `res.json()` con `try/catch`; si Groq responde no-2xx, `console.error` con el status y el mensaje original, y devolver el mismo `status` con el mensaje propio (401, 429, 5xx u "Otro").
  - Archivo: `app/api/chat/route.ts`
  - Verificar: con una `GROQ_API_KEY` falsa en `.env` (reiniciando el servidor), Hoppscotch devuelve `401` y `{ "error": "La clave de la API no es válida. Revisa la configuración." }`; el mensaje original de Groq solo aparece en la terminal. Restaurar la clave real después.

- [ ] T1.5 Respuesta 2xx con `{ reply, model, usage }`
  - Qué: extraer `choices[0].message.content`, `data.model` y `data.usage`; si falta alguno, `console.error` y devolver `502` con el mensaje "Otro".
  - Archivo: `app/api/chat/route.ts`
  - Verificar: en Hoppscotch, `POST /api/chat` con `{ "messages": [{ "role": "user", "content": "Hola" }] }` → `200` con `reply` (string), `model` (string) y `usage` con `prompt_tokens`, `completion_tokens` y `total_tokens`.

- [ ] T1.6 Revisión de la fase
  - Qué: confirmar que la clave solo se lee de `process.env`, que ninguna respuesta de error lleva textos de Groq ni la clave, y que no se usa ningún SDK.
  - Archivo: `app/api/chat/route.ts`
  - Verificar: `npx tsc --noEmit` sin errores; buscar `groq-sdk`, `openai` y `axios` en el proyecto (fuera de `node_modules`) → sin resultados.

---

## Fase 2 — Cliente: envío real a `/api/chat`

- [ ] T2.1 `handleSend` asíncrono con historial actualizado
  - Qué: convertir `handleSend` en `async`; construir `nextMessages = [...messages, mensajeUsuario]` y usarlo en `setMessages(nextMessages)` y en el body (plan §3.3).
  - Archivo: `components/chat-interface.tsx`
  - Verificar: `npx tsc --noEmit` sin errores.

- [ ] T2.2 `fetch` a `/api/chat` con `try/catch/finally`
  - Qué: `try`: `await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })` y leer el JSON; si `response.ok`, añadir la respuesta con `setMessages(prev => [...prev, { role: 'assistant', content: reply }])`. `catch` (fallo de red en el navegador): "No se pudo conectar con el servicio. Comprueba tu conexión.". `finally`: `setIsThinking(false)`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: en el navegador, enviar "Hola" → aparece la respuesta del asistente.

- [ ] T2.3 Comprobar que se envía el historial completo
  - Qué: confirmar que cada petición lleva todos los mensajes anteriores más el nuevo.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: enviar 2 mensajes seguidos; en DevTools > Network > `chat` > Payload, la segunda petición contiene 3 mensajes (usuario, asistente, usuario).

---

## Fase 3 — Loading y errores en la UI

- [ ] T3.1 Activar el indicador de carga
  - Qué: `setIsThinking(true)` justo antes del `fetch` para mostrar el indicador "Thinking" que ya existe en `ChatWindow`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: en el navegador, con DevTools > Network > throttling "Slow 4G", enviar un mensaje → se ve "Thinking" hasta que llega la respuesta y desaparece después.

- [ ] T3.2 Bloquear input y botón mientras se espera
  - Qué: pasar `isThinking` a `ChatInput`, desactivar input y botón de enviar, y salir de `handleSend` si `isThinking` es `true`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: con throttling activo, pulsar Enter varias veces → solo sale 1 petición en DevTools > Network.

- [ ] T3.3 Mostrar errores de la API en el banner
  - Qué: si `!response.ok`, poner `data.error` (ya traducido por la API Route) en `errorMessage`; en el `catch`, el mensaje de fallo de red. El mensaje del usuario se queda en el historial.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: (a) con `GROQ_API_KEY` falsa → el banner muestra "La clave de la API no es válida. Revisa la configuración." y se puede cerrar; (b) con DevTools > Network > "Offline" → el banner muestra "No se pudo conectar con el servicio. Comprueba tu conexión.". En ningún caso aparece un texto técnico ni la UI se queda en "Thinking".

- [ ] T3.4 Limpiar el error al reenviar
  - Qué: confirmar que `errorMessage` se limpia al enviar un mensaje nuevo (ya se hace en `handleSend`).
  - Archivo: `components/chat-interface.tsx`
  - Verificar: tras provocar un error y restaurar la clave, enviar otro mensaje → el banner desaparece.

---

## Fase 4 — Métricas

- [ ] T4.1 Medir el tiempo de respuesta
  - Qué: `performance.now()` antes y después del `fetch`; `lastResponseTime` en ms redondeado.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: tras enviar un mensaje, "Response time" muestra un valor en ms parecido al tiempo de la petición en DevTools > Network.

- [ ] T4.2 Acumular `usage` y guardar el modelo
  - Qué: en respuesta correcta, `setStats(prev => ...)` sumando `prompt_tokens` y `completion_tokens` y guardando `model = data.model`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: enviar 2 mensajes; "Prompt tokens" y "Completion tokens" son la suma de los `usage` de las 2 respuestas (ver DevTools > Network > Response); "Total tokens" = prompt + completion.

- [ ] T4.3 Calcular tokens/segundo
  - Qué: `tokensPerSecond = completion_tokens / (lastResponseTime / 1000)`, con 1 decimal y protegido contra división por cero.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: el valor mostrado coincide con el cálculo a mano a partir de `completion_tokens` de la última respuesta y "Response time"; nunca aparece `Infinity` ni `NaN`.

- [ ] T4.4 Modelo vacío → "—"
  - Qué: cuando `stats.model` esté vacío (sesión nueva), mostrar "—" donde se muestra el modelo.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: con la conversación vacía se ve "—"; tras la primera respuesta se ve el nombre del modelo.

- [ ] T4.5 Revisión de la fase
  - Qué: comprobar tipos.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: `npx tsc --noEmit` sin errores.

---

## Fase 5 — Persistencia en `localStorage`

- [ ] T5.1 Estado `isLoaded`
  - Qué: añadir `const [isLoaded, setIsLoaded] = useState(false)` (estado, no `useRef`; plan §3.2).
  - Archivo: `components/chat-interface.tsx`
  - Verificar: `npx tsc --noEmit` sin errores.

- [ ] T5.2 Cargar al montar
  - Qué: `useEffect` con `[]` que lee `groq-chat-session`, hace `JSON.parse` dentro de `try/catch`, valida la forma mínima, aplica `setMessages` y `setStats` y al final `setIsLoaded(true)`. `localStorage` solo dentro del efecto (plan §3.1).
  - Archivo: `components/chat-interface.tsx`
  - Verificar: en DevTools > Application > Local Storage, crear a mano `groq-chat-session` con un JSON válido y recargar → se ven los mensajes y las stats. Poner un valor corrupto (`abc`) y recargar → la app arranca limpia, sin errores en la consola.

- [ ] T5.3 Guardar al cambiar
  - Qué: `useEffect` con `[messages, stats, isLoaded]`; si `!isLoaded`, salir; si no, guardar `JSON.stringify({ messages, stats })`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: enviar un mensaje → en DevTools > Application > Local Storage, `groq-chat-session` contiene `messages` y `stats` actualizados.

- [ ] T5.4 Comprobar que la recarga no pisa el historial
  - Qué: confirmar que el guardado no escribe valores vacíos antes de cargar.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: con una conversación de 2+ mensajes, recargar la página 3 veces → mensajes y tokens siguen iguales en la UI y en Local Storage; no hay errores de hidratación en la consola.

- [ ] T5.5 Borrar la conversación
  - Qué: `handleClear` reinicia el estado y llama a `localStorage.removeItem('groq-chat-session')`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: pulsar "Clear conversation" → UI vacía y stats a cero; recargar → sigue vacía y la clave no aparece en Local Storage (o contiene la sesión vacía).

---

## Fase 6 — Limpieza de datos falsos de v0

- [ ] T6.1 Quitar horas y fecha fijas
  - Qué: eliminar `10:41 AM` y `10:42 AM` de `MessageBubble`, y "Today, November 27" de `ChatWindow`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: en el navegador no aparece ninguna hora ni fecha en el chat.

- [ ] T6.2 Quitar "Copied-ready" y la prop `index`
  - Qué: eliminar el botón "Copied-ready" y la acción ligada a `index === 1`; quitar la prop `index` de `MessageBubble`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: `npx tsc --noEmit` sin errores; en el navegador no aparece "Copied-ready".

- [ ] T6.3 Quitar "Started today at 10:38 AM"
  - Qué: eliminar el texto de la tarjeta de sesión en `StatsPanel`.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: en el navegador el texto no aparece y la tarjeta no queda descuadrada.

- [ ] T6.4 Quitar textos del `Header` y del footer
  - Qué: eliminar "All systems operational" y el avatar "JD" del `Header`, y "v1.4.2" del footer.
  - Archivo: `components/chat-interface.tsx`
  - Verificar: en el navegador no aparecen; no quedan contenedores vacíos ni separadores huérfanos.

- [ ] T6.5 Confirmar el branding que se mantiene
  - Qué: comprobar que siguen "Enterprise-grade privacy", "Your conversations are private and secure" y "© 2026 Consulting AI".
  - Archivo: `components/chat-interface.tsx`
  - Verificar: los 3 textos se ven en el navegador; `npx tsc --noEmit` sin errores.

---

## Fase 7 — Documentación

- [ ] T7.1 `.env.example`
  - Qué: crear el archivo con `GROQ_API_KEY=` y `GROQ_MODEL=` sin valores.
  - Archivo: `.env.example`
  - Verificar: el archivo existe y ninguna variable tiene valor.

- [ ] T7.2 Excepción en `.gitignore`
  - Qué: añadir `!.env.example` justo debajo de `.env*`.
  - Archivo: `.gitignore`
  - Verificar: `git status` muestra `.env.example` como archivo nuevo y no muestra `.env`.

- [ ] T7.3 README: descripción, instalación y arquitectura
  - Qué: descripción y referencia a la captura `docs/screenshot.png` (se añade manualmente al final); instalación (`npm install`, copiar `.env.example` a `.env`, `npm run dev`); arquitectura y flujo de la spec.
  - Archivo: `README.md`
  - Verificar: seguir los pasos desde cero en una carpeta limpia funciona.

- [ ] T7.4 README: decisión de usar API Route
  - Qué: explicar que Groq se llama desde `route.ts` para no exponer la API Key en el navegador, con `fetch` nativo y las cabeceras `Authorization: Bearer` y `Content-Type: application/json` puestas a mano.
  - Archivo: `README.md`
  - Verificar: la sección existe y menciona las dos cabeceras.

- [ ] T7.5 README: métricas y persistencia
  - Qué: métricas que se muestran y cómo se calculan (el tiempo incluye red y API Route); persistencia y su limitación (un solo navegador, una sola conversación).
  - Archivo: `README.md`
  - Verificar: las dos secciones existen.

- [ ] T7.6 Revisión final de secretos
  - Qué: confirmar que la clave real no aparece en ningún archivo que se suba.
  - Archivo: `README.md`, `.env.example`
  - Verificar: buscar el prefijo de la clave (`gsk_`) en el proyecto (fuera de `.env` y `node_modules`) → sin resultados.

---

## Checklist de entrega

- [ ] 1. La API de Groq se llama correctamente con fetch incluyendo las cabeceras Authorization: Bearer y Content-Type: application/json en cada petición → T1.1–T1.6
- [ ] 2. El historial completo de la conversación se envía en cada llamada a la API (comunicación stateless gestionada en el cliente) → T2.1, T2.3
- [ ] 3. La promesa se gestiona con async/await y se muestra un estado de carga mientras se espera la respuesta → T2.1, T2.2, T3.1, T3.2
- [ ] 4. Los errores de la API se capturan y se muestran al usuario como mensajes comprensibles, sin fallos silenciosos ni errores técnicos en pantalla → T1.1–T1.5, T2.2, T3.3, T3.4
- [ ] 5. useState gestiona correctamente los mensajes, el estado de carga y las métricas → T2.1, T2.2, T3.1, T4.1–T4.3
- [ ] 6. useEffect se usa para cargar y sincronizar el historial de la conversación desde localStorage → T5.1–T5.4
- [ ] 7. Los datos de tokens del objeto usage se acumulan y muestran correctamente a lo largo de toda la sesión → T1.5, T4.2
- [ ] 8. La conversación persiste tras una recarga de página y puede borrarse manualmente → T5.2–T5.5
- [ ] 9. Al menos una métrica adicional, además del conteo de tokens, es visible en la interfaz → T4.1, T4.3, T4.4

