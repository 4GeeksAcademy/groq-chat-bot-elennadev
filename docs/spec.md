# SPEC — Habla con la Máquina (chat con Groq)

## 1. Objetivo
Prototipo de chat en Next.js que conversa con un modelo de Groq y muestra el consumo de tokens de la sesión. La conversación sobrevive a una recarga de página.

## 2. Arquitectura

```
app/
├── page.tsx              → renderiza <ChatInterface />
└── api/chat/route.ts     → servidor: llama a Groq con fetch + Bearer token
components/
└── chat-interface.tsx    → estado (useState/useEffect) + componentes de UI
design_references/        → export original de v0 (solo consulta, no se usa en la app)
docs/
└── spec.md               → este documento
.env                      → GROQ_API_KEY, GROQ_MODEL (no se sube a GitHub)
.env.example              → mismas variables, sin valores
```

Flujo:

```
Usuario → ChatInterface → fetch('/api/chat') → route.ts → Groq API
                        ←       JSON         ←          ←
```

## 3. Esquema de datos

```ts
type Message = { role: 'user' | 'assistant'; content: string }

type Stats = {
  promptTokens: number      // acumulado de la sesión
  completionTokens: number  // acumulado de la sesión
  model: string             // modelo de la última respuesta
  lastResponseTime: number  // ms, medido en el cliente
  tokensPerSecond: number   // completion_tokens / (lastResponseTime / 1000)
}
// totalTokens = promptTokens + completionTokens (se calcula, no se guarda)
```

## 4. Contrato de la API interna: `POST /api/chat`

**Request**

```json
{ "messages": [ { "role": "user", "content": "..." } ] }
```

Se envía siempre el historial **completo** (la API de Groq no guarda estado entre llamadas).

**Response 200**

```json
{
  "reply": "string",
  "model": "string",
  "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
}
```

**Response error (4xx / 5xx)**

```json
{ "error": "mensaje legible para mostrar en la UI" }
```

## 5. Estado en `ChatInterface`

| Estado | Tipo | Uso |
|---|---|---|
| `messages` | `Message[]` | Historial de la conversación |
| `stats` | `Stats` | Tokens acumulados y métricas |
| `value` | `string` | Texto del input |
| `isThinking` | `boolean` | Indicador de carga |
| `errorMessage` | `string \| null` | Error visible en la UI |

## 6. Comportamiento

### Enviar mensaje
1. Añadir el mensaje del usuario a `messages` y vaciar el input.
2. `isThinking = true` y empezar a cronometrar.
3. `fetch` POST `/api/chat` con el historial completo (`async/await` + `try/catch`).
4. Si `!response.ok` → mostrar `error`. Si ok → añadir la respuesta y sumar `usage` a `stats`.
5. `isThinking = false` siempre (en `finally`).

### Persistencia (`localStorage`, clave `groq-chat-session`)
- Se guardan `messages` **y** `stats`, para que los tokens sigan cuadrando con el historial tras recargar.
- Al montar: `useEffect` carga `{ messages, stats }`.
- Al cambiar `messages` o `stats`: `useEffect` guarda.
- No guardar antes de haber cargado (si no, se pisan los datos con valores vacíos).
- "Clear conversation": reinicia el estado y hace `localStorage.removeItem`.

## 7. Restricciones obligatorias
- La API de Groq se llama **solo con `fetch` nativo**: prohibido usar SDKs (p. ej. `groq-sdk`, `openai`) o librerías de envoltorio (`axios`, etc.).
- Cada petición a Groq incluye manualmente las cabeceras:
  - `Authorization: Bearer <GROQ_API_KEY>`
  - `Content-Type: application/json`
- La API Key solo se lee desde variables de entorno; nunca aparece en el código.

## 8. Decisiones
1. **Persistencia de `stats`** además de los mensajes (el ejercicio solo exige los mensajes).
2. **Métricas extra:** modelo, tiempo de respuesta y tokens/segundo (el ejercicio exige al menos una).
3. **Llamada a Groq desde la API Route** (`route.ts`), no desde el navegador, para no exponer la API Key. Se sigue usando `fetch` con `Authorization: Bearer` y `Content-Type: application/json`. Se explicará en el README.

## 9. Fuera de alcance
- Streaming de respuestas
- Autenticación
- Varias conversaciones
- Tests
