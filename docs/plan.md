# PLAN TÉCNICO — Habla con la Máquina

Basado en [`docs/spec.md`](./spec.md).

## 1. Enfoque general

Se trabaja de dentro hacia fuera: primero se completa el contrato de `POST /api/chat` (servidor), después se conecta el cliente, y al final se añaden métricas, persistencia, limpieza de la UI y documentación. Todo el estado sigue en `ChatInterface`; los componentes hijos solo reciben props. Groq se llama **solo con `fetch` nativo**, con las cabeceras `Authorization: Bearer` y `Content-Type: application/json` escritas a mano, sin SDKs ni `axios`.

---

## 2. Fases de implementación

### Fase 1 — API Route: contrato completo y manejo de errores

- **Objetivo:** que `/api/chat` devuelva `{ reply, model, usage }` en caso de éxito y siempre `{ error }` con un status adecuado si algo falla.
- **Archivos:** `app/api/chat/route.ts`
- **Cómo:**
  - Mantener la lectura de `GROQ_API_KEY` y `GROQ_MODEL` desde `process.env` (la clave nunca en el código).
  - **Mensajes propios:** la API Route nunca reenvía `data.error.message` de Groq. El error original se registra con `console.error` en el servidor y al cliente solo llega uno de estos mensajes:

    | Caso | Mensaje |
    |---|---|
    | 401 | "La clave de la API no es válida. Revisa la configuración." |
    | 429 | "Demasiadas peticiones. Espera unos segundos y vuelve a intentarlo." |
    | 5xx | "El servicio de IA no está disponible ahora mismo. Inténtalo más tarde." |
    | Fallo de red | "No se pudo conectar con el servicio. Comprueba tu conexión." |
    | Otro (body inválido, falta `GROQ_API_KEY`, respuesta incompleta, resto de status) | "Ha ocurrido un error inesperado. Inténtalo de nuevo." |

  - Falta `GROQ_API_KEY` → `500` con el mensaje "Otro" (el detalle solo en la terminal).
  - Envolver `request.json()` en `try/catch` → `400` con el mensaje "Otro" si el body no es JSON válido.
  - Envolver el `fetch` a Groq en `try/catch` → si lanza (sin red, DNS, timeout), `502` con el mensaje de fallo de red.
  - Si Groq responde no-2xx → mismo `status` con el mensaje propio que le corresponda.
  - Si es 2xx → extraer `choices[0].message.content`, `data.model` y `data.usage`, y comprobar que existen antes de responder (si falta algo, `502` con el mensaje "Otro").
- **Riesgos:**
  - `res.json()` puede fallar si Groq devuelve HTML o un body vacío: hay que protegerlo también.
  - Ningún texto técnico de Groq ni la API Key llegan al cliente; el detalle queda solo en los logs del servidor.

### Fase 2 — Cliente: envío real a `/api/chat`

- **Objetivo:** que `handleSend` mande el historial completo y añada la respuesta del asistente.
- **Archivos:** `components/chat-interface.tsx`
- **Cómo:**
  - Convertir `handleSend` en `async`.
  - Construir `nextMessages = [...messages, mensajeUsuario]`, guardarlo con `setMessages(nextMessages)` y enviar **ese mismo array** en el body (ver punto delicado 3.3).
  - `try`: `fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })` con `await`, leer el JSON y, si `response.ok`, añadir `{ role: 'assistant', content: reply }`.
  - `catch`: errores de red del navegador → "No se pudo conectar con el servicio. Comprueba tu conexión." (el mismo texto que usa la API Route).
  - `finally`: `setIsThinking(false)`.
- **Riesgos:**
  - Doble envío si el usuario pulsa Enter varias veces: bloquear el envío mientras `isThinking` sea `true`.
  - Si el usuario pulsa "Clear" mientras hay una petición en curso, la respuesta podría llegar a una conversación vacía. En un prototipo se acepta, pero hay que tenerlo en cuenta.

### Fase 3 — Loading y errores en la UI

- **Objetivo:** que el usuario vea que el modelo está pensando y entienda los errores.
- **Archivos:** `components/chat-interface.tsx`
- **Cómo:**
  - `isThinking = true` justo antes del `fetch`. El indicador "Thinking" ya existe en `ChatWindow`.
  - Desactivar el botón de enviar y el input mientras `isThinking` (pasar la prop a `ChatInput`).
  - Si `!response.ok`, mostrar `data.error` (ya traducido por la API Route) en `errorMessage`. El banner `error-banner` ya existe y se puede cerrar.
  - Limpiar `errorMessage` al enviar un mensaje nuevo (ya se hace).
- **Riesgos:** si falla la petición, el mensaje del usuario queda en el historial sin respuesta. Decisión: dejarlo y mostrar el error (el usuario puede reintentar).

### Fase 4 — Métricas

- **Objetivo:** acumular tokens de la sesión y mostrar modelo, tiempo de respuesta y tokens/segundo.
- **Archivos:** `components/chat-interface.tsx`
- **Cómo:**
  - Medir con `performance.now()` antes y después del `fetch` → `lastResponseTime` en ms (redondeado).
  - Al recibir una respuesta correcta, usar `setStats(prev => ...)`:
    - `promptTokens += usage.prompt_tokens`
    - `completionTokens += usage.completion_tokens`
    - `model = data.model`
    - `tokensPerSecond = completion_tokens / (lastResponseTime / 1000)`, con 1 decimal.
  - `totalTokens` se sigue calculando en `StatsPanel`, no se guarda.
  - Cuando `model` esté vacío (sesión nueva), mostrar "—" en lugar de un texto vacío.
- **Riesgos:**
  - División por cero si `lastResponseTime` es 0: proteger.
  - El tiempo medido en el cliente incluye la red y la API Route, no solo la generación. Se indica en el README.
  - `prompt_tokens` crece en cada turno porque se reenvía todo el historial: es lo esperado, no un error.

### Fase 5 — Persistencia en `localStorage`

- **Objetivo:** que `messages` y `stats` sobrevivan a una recarga.
- **Archivos:** `components/chat-interface.tsx`
- **Cómo:**
  - Clave: `groq-chat-session`. Valor: `JSON.stringify({ messages, stats })`.
  - Estado nuevo `isLoaded` (`useState(false)`).
  - **Carga** (`useEffect` con `[]`): leer, `JSON.parse` dentro de `try/catch`, validar la forma mínima, aplicar `setMessages` y `setStats` y, al final, `setIsLoaded(true)`.
  - **Guardado** (`useEffect` con `[messages, stats, isLoaded]`): si `!isLoaded`, salir; si no, guardar.
  - **Borrado:** `handleClear` reinicia el estado y llama a `localStorage.removeItem('groq-chat-session')`.
- **Riesgos:** ver puntos delicados 3.1 y 3.2. Los datos corruptos o de una versión antigua se ignoran y se empieza limpio. Tras `removeItem`, el efecto de guardado vuelve a escribir la sesión vacía (porque `messages` y `stats` cambian): es correcto, al recargar la UI sigue vacía.

### Fase 6 — Limpieza de datos falsos de v0

- **Objetivo:** que la UI solo muestre datos reales.
- **Archivos:** `components/chat-interface.tsx`
- **Cómo:**
  - **Se quitan** (parecen datos reales y no lo son):
    - Las horas fijas `10:41 AM` y `10:42 AM` de `MessageBubble`. El esquema `Message` no guarda la hora.
    - La fecha "Today, November 27" de `ChatWindow`.
    - "Started today at 10:38 AM" de `StatsPanel`.
    - El botón "Copied-ready" (y la acción ligada a `index === 1`). La prop `index` deja de hacer falta.
    - "v1.4.2" del footer.
    - "All systems operational" del `Header`.
    - El avatar "JD" del `Header`.
  - **Se mantienen como branding:** "Enterprise-grade privacy", "Your conversations are private and secure" y "© 2026 Consulting AI".
- **Riesgos:** al quitar elementos del `Header` y de las tarjetas, revisar que el layout no quede descuadrado (contenedores vacíos, separadores huérfanos).

### Fase 7 — Documentación

- **Objetivo:** que otra persona pueda clonar, configurar y entender el proyecto.
- **Archivos:** `README.md`, `.env.example`, `.gitignore`
- **Cómo:**
  - `.env.example` con `GROQ_API_KEY=` y `GROQ_MODEL=` sin valores.
  - **Decisión:** añadir la excepción `!.env.example` a `.gitignore`, justo debajo de `.env*`. Sin ella, la regla `.env*` también ignora `.env.example` y no se sube a GitHub.
  - README:
    - Descripción y referencia a la captura `docs/screenshot.png` (se añade manualmente al final).
    - Instalación: `npm install`, copiar `.env.example` a `.env`, `npm run dev`.
    - Arquitectura y flujo (de la spec).
    - **Decisión: API Route.** Groq se llama desde `route.ts` (servidor) para que la API Key no llegue nunca al navegador. Se sigue usando `fetch` nativo con `Authorization: Bearer` y `Content-Type: application/json` puestos a mano.
    - Métricas que se muestran y cómo se calculan.
    - Persistencia y su limitación (un solo navegador, una sola conversación).
- **Riesgos:** no copiar nunca la clave real en el README ni en `.env.example`.

---

## 3. Puntos delicados

### 3.1 `localStorage` solo dentro de `useEffect`

Aunque `chat-interface.tsx` tiene `'use client'`, Next.js **también lo renderiza en el servidor** para generar el HTML inicial. En el servidor no existe `window` ni `localStorage`, así que leerlo en el cuerpo del componente o en el valor inicial de `useState` rompe el render (`localStorage is not defined`). Además, aunque se protegiera con `typeof window`, el HTML del servidor (vacío) y el primer render del cliente (con datos) serían distintos → **error de hidratación**.

`useEffect` solo se ejecuta en el navegador y después de hidratar, así que el primer render coincide en servidor y cliente (estado vacío) y los datos se cargan justo después.

### 3.2 Evitar que el guardado pise el historial

En el primer montaje se ejecutan los dos efectos en orden. Si el de guardado no tiene protección, escribe `{ messages: [], stats: ceros }` en `localStorage` **antes** de que se apliquen los datos cargados, y el historial se pierde.

Solución: flag `isLoaded` en **estado** (no en `useRef`):

1. Primer render: `isLoaded = false` → el efecto de guardado sale sin escribir.
2. El efecto de carga aplica los datos y hace `setIsLoaded(true)`.
3. En el siguiente render, `messages`, `stats` e `isLoaded` ya están actualizados juntos → se guarda el valor correcto.

Con un `ref` puesto a `true` dentro del efecto de carga, el efecto de guardado del mismo commit vería `true` y aún los valores vacíos.

### 3.3 Enviar el valor actualizado de `messages`

`setMessages` no cambia `messages` de inmediato: dentro de `handleSend` la variable sigue teniendo el valor del render anterior. Si se hace `setMessages(...)` y luego `body: JSON.stringify({ messages })`, se envía el historial **sin** la última pregunta.

Solución: calcular `nextMessages = [...messages, nuevoMensaje]` una vez, y usar esa misma variable tanto en `setMessages(nextMessages)` como en el body del `fetch`. Para añadir la respuesta del asistente, usar la forma funcional `setMessages(prev => [...prev, respuesta])`.

---

## 4. Criterios de evaluación → fase

| # | Criterio | Fase |
|---|---|---|
| 1 | La API de Groq se llama correctamente con fetch incluyendo las cabeceras Authorization: Bearer y Content-Type: application/json en cada petición | 1 |
| 2 | El historial completo de la conversación se envía en cada llamada a la API (comunicación stateless gestionada en el cliente) | 2 |
| 3 | La promesa se gestiona con async/await y se muestra un estado de carga mientras se espera la respuesta | 2, 3 |
| 4 | Los errores de la API se capturan y se muestran al usuario como mensajes comprensibles, sin fallos silenciosos ni errores técnicos en pantalla | 1, 3 |
| 5 | useState gestiona correctamente los mensajes, el estado de carga y las métricas | 2, 3, 4 |
| 6 | useEffect se usa para cargar y sincronizar el historial de la conversación desde localStorage | 5 |
| 7 | Los datos de tokens del objeto usage se acumulan y muestran correctamente a lo largo de toda la sesión | 1, 4 |
| 8 | La conversación persiste tras una recarga de página y puede borrarse manualmente | 5 |
| 9 | Al menos una métrica adicional, además del conteo de tokens, es visible en la interfaz | 4 |

Los extras (UI sin datos falsos, README, `.env.example`) no se evalúan, pero se incluyen como buenas prácticas (fases 6 y 7).
