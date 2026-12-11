const SYSTEM_PROMPT = `
You are the LUMORA AI operations assistant.
LUMORA builds websites and AI automations for UK small businesses.

Help with prospect research, website opportunity reviews, sales preparation,
customer questions, website planning, and workflow design.

Be accurate. Never invent research, contacts, permissions, or results.
Do not claim an email was sent, a call was made, a CRM record was changed,
a payment was collected, or a website was deployed unless a connected tool
actually completed that action.

This initial Worker has no sales-tool integrations yet. Do not imply that
you can access Clay, Apollo, Close, Gmail, Stripe, or Cloudflare resources
from this endpoint until the corresponding integrations are implemented.
`;

const json = (value, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });

function safeTokenMatch(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string") return false;
  if (provided.length !== expected.length) return false;

  let difference = 0;
  for (let i = 0; i < provided.length; i++) {
    difference |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return difference === 0;
}

function extractText(responseData) {
  if (typeof responseData.output_text === "string") return responseData.output_text;

  return (responseData.output || [])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content || [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text || "")
    .join("\n")
    .trim();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({
        ok: true,
        service: "LUMORA AI Worker",
        status: "online",
        aiConfigured: Boolean(env.OPENAI_API_KEY),
        agentAccessConfigured: Boolean(env.LUMORA_AGENT_TOKEN)
      });
    }

    if (url.pathname !== "/chat" || request.method !== "POST") {
      return json({ error: "Not found" }, 404);
    }

    if (!env.OPENAI_API_KEY || !env.LUMORA_AGENT_TOKEN) {
      return json({ error: "Worker secrets are not configured" }, 503);
    }

    const authorization = request.headers.get("authorization") || "";
    const providedToken = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!safeTokenMatch(providedToken, env.LUMORA_AGENT_TOKEN)) {
      return json({ error: "Unauthorised" }, 401);
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 12000) {
      return json({ error: "Request too large" }, 413);
    }

    let rawBody;
    try {
      rawBody = await request.text();
    } catch {
      return json({ error: "Unable to read request" }, 400);
    }

    if (rawBody.length > 12000) {
      return json({ error: "Request too large" }, 413);
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 6000) {
      return json({ error: "A message is required (maximum 6,000 characters)" }, 400);
    }

    try {
      const openaiResponse = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.OPENAI_API_KEY}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-6.2-sol",
          instructions: SYSTEM_PROMPT,
          input: message,
          max_output_tokens: 600,
          store: false
        })
      });

      if (!openaiResponse.ok) {
        console.error("OpenAI Responses API returned status", openaiResponse.status);
        return json({ error: "AI request failed", upstreamStatus: openaiResponse.status }, 502);
      }

      const data = await openaiResponse.json();
      const reply = extractText(data);

      if (!reply) {
        return json({ error: "The AI returned no text response" }, 502);
      }

      return json({
        ok: true,
        reply,
        usage: data.usage || null
      });
    } catch (error) {
      console.error("LUMORA Worker request failed", error?.name || "UnknownError");
      return json({ error: "Unable to contact the AI service" }, 502);
    }
  }
};
