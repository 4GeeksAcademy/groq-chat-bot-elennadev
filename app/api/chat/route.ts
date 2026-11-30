type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type GroqResponse = {
  model?: string;
  choices?: { message?: { content?: string } }[];
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  error?: { message?: string };
};

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// Mensajes que ve el usuario. El detalle técnico solo se registra en el servidor.
const ERROR_MESSAGES = {
  unauthorized: "La clave de la API no es válida. Revisa la configuración.",
  rateLimited: "Demasiadas peticiones. Espera unos segundos y vuelve a intentarlo.",
  unavailable: "El servicio de IA no está disponible ahora mismo. Inténtalo más tarde.",
  network: "No se pudo conectar con el servicio. Comprueba tu conexión.",
  unexpected: "Ha ocurrido un error inesperado. Inténtalo de nuevo.",
} as const;

function messageForStatus(status: number): string {
  if (status === 401) return ERROR_MESSAGES.unauthorized;
  if (status === 429) return ERROR_MESSAGES.rateLimited;
  if (status >= 500) return ERROR_MESSAGES.unavailable;
  return ERROR_MESSAGES.unexpected;
}

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";

  if (!apiKey) {
    console.error("[api/chat] Falta GROQ_API_KEY en las variables de entorno");
    return errorResponse(ERROR_MESSAGES.unexpected, 500);
  }

  let messages: ChatMessage[] | undefined;
  try {
    ({ messages } = (await request.json()) as { messages?: ChatMessage[] });
  } catch (error) {
    console.error("[api/chat] Body no es JSON válido:", error);
    return errorResponse(ERROR_MESSAGES.unexpected, 400);
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    console.error("[api/chat] Body sin array 'messages' válido");
    return errorResponse(ERROR_MESSAGES.unexpected, 400);
  }

  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, messages }),
    });
  } catch (error) {
    console.error("[api/chat] Fallo de red al llamar a Groq:", error);
    return errorResponse(ERROR_MESSAGES.network, 502);
  }

  let data: GroqResponse | null = null;
  try {
    data = (await res.json()) as GroqResponse;
  } catch (error) {
    console.error(`[api/chat] Groq respondió ${res.status} con un body que no es JSON:`, error);
  }

  if (!res.ok) {
    console.error(`[api/chat] Groq respondió ${res.status}:`, data?.error?.message ?? "(sin mensaje)");
    return errorResponse(messageForStatus(res.status), res.status);
  }

  const reply = data?.choices?.[0]?.message?.content;
  const usage = data?.usage;

  if (typeof reply !== "string" || typeof data?.model !== "string" || !usage) {
    console.error("[api/chat] Respuesta de Groq incompleta:", data);
    return errorResponse(ERROR_MESSAGES.unexpected, 502);
  }

  return Response.json({
    reply,
    model: data.model,
    usage: {
      prompt_tokens: usage.prompt_tokens,
      completion_tokens: usage.completion_tokens,
      total_tokens: usage.total_tokens,
    },
  });
}
