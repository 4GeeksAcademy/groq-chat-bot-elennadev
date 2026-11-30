# Habla con la Máquina — chat con Groq

Prototipo de chat en Next.js que conversa con un modelo de [Groq](https://groq.com) y muestra el consumo de tokens de la sesión. La conversación se guarda en el navegador y sobrevive a una recarga de página.

![Captura de la aplicación](docs/screenshot.png)

## Instalación

Requisitos: Node.js 20+ y una API Key de Groq.

```bash
npm install
cp .env.example .env   # rellena GROQ_API_KEY y GROQ_MODEL
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

| Variable | Descripción |
|---|---|
| `GROQ_API_KEY` | Clave de la API de Groq. Solo se lee en el servidor. |
| `GROQ_MODEL` | Modelo a usar (p. ej. `qwen/qwen3.8-27b`). |

`.env` no se sube a GitHub; `.env.example` tiene las mismas variables sin valores.

## Arquitectura

```
app/
├── page.tsx              → renderiza <ChatInterface />
└── api/chat/route.ts     → servidor: llama a Groq con fetch + Bearer token
components/
└── chat-interface.tsx    → estado (useState/useEffect) + componentes de UI
design_references/        → export original de v0 (solo consulta, no se usa en la app)
docs/                     → spec, plan técnico y tareas
```

Flujo:

```
Usuario → ChatInterface → fetch('/api/chat') → route.ts → Groq API
                        ←       JSON         ←          ←
```

En cada petición se envía el **historial completo**: la API de Groq no guarda estado entre llamadas, así que es el cliente quien mantiene la conversación.

## Decisión: llamar a Groq desde una API Route

Groq se llama desde `app/api/chat/route.ts` (servidor) y no desde el navegador. Así la API Key **nunca llega al navegador**: si el `fetch` se hiciera en el cliente, la clave quedaría visible en el código JavaScript y en la pestaña Network de DevTools.

La llamada sigue haciéndose con **`fetch` nativo**, sin SDKs (`groq-sdk`, `openai`) ni librerías como `axios`, y con las cabeceras escritas a mano en cada petición:

- `Authorization: Bearer <GROQ_API_KEY>`
- `Content-Type: application/json`

Si algo falla, la API Route registra el error original con `console.error` en el servidor y al usuario solo le llega un mensaje comprensible:

| Caso | Mensaje |
|---|---|
| 401 | La clave de la API no es válida. Revisa la configuración. |
| 429 | Demasiadas peticiones. Espera unos segundos y vuelve a intentarlo. |
| 5xx | El servicio de IA no está disponible ahora mismo. Inténtalo más tarde. |
| Fallo de red | No se pudo conectar con el servicio. Comprueba tu conexión. |
| Otro | Ha ocurrido un error inesperado. Inténtalo de nuevo. |

## Métricas

El panel lateral muestra:

- **Tokens de prompt y de completion**, acumulados durante toda la sesión a partir del objeto `usage` de cada respuesta. El total es la suma de ambos.
- **Modelo** de la última respuesta.
- **Tiempo de respuesta** de la última petición, en ms. Se mide en el cliente con `performance.now()`, así que incluye la red y la API Route, no solo la generación del modelo.
- **Tokens por segundo**: `completion_tokens / (tiempo de respuesta / 1000)`.

Los tokens de prompt crecen en cada turno porque se reenvía todo el historial: es lo esperado.

## Persistencia

Los mensajes y las métricas se guardan en `localStorage` (clave `groq-chat-session`), así que los tokens siguen cuadrando con el historial tras recargar. "Clear conversation" borra el estado y la clave.

Limitaciones: la conversación solo existe en ese navegador y hay una única conversación.
