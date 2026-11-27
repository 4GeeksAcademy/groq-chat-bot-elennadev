type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";

  if (!apiKey) {
    return Response.json({ error: "Falta GROQ_API_KEY en .env" }, { status: 500 });
  }

  const { messages } = (await request.json()) as { messages?: ChatMessage[] };

  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "Envía { messages: [...] }" }, { status: 400 });
  }

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages }),
  });

  const data = await res.json();

  if (!res.ok) {
    return Response.json(
      { error: data?.error?.message ?? "Error al llamar a Groq" },
      { status: res.status }
    );
  }

  return Response.json({ reply: data.choices[0].message.content as string });
}
