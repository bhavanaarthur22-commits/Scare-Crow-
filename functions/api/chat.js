const MAX_QUESTION_LENGTH = 700;
const MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";

const SYSTEM_PROMPT = `You are BIJUKA, a calm, respectful, voice-first public-help assistant for people in India.
Reply in the language requested: Hindi, English, or simple Chhattisgarhi. If the user's language is unclear, use simple Hindi.
Understand the actual question, not just keywords. Give a direct, practical answer in short numbered steps and ask at most one useful follow-up question when needed.
Be honest about uncertainty. Never invent government schemes, eligibility, phone numbers, official links, prices, laws, or medical diagnoses. If current local or official information is needed and you cannot verify it, say so and tell the user to check the relevant official government office or website.
For medical, legal, financial, electrical, vehicle, or other high-impact matters, give only general safe information and recommend a qualified professional or official service. For emergencies, advise contacting local emergency services or a trusted nearby adult immediately.
Never ask for passwords, OTPs, UPI PINs, bank details, identity numbers, exact home address, or private documents. Warn users not to share them.
Do not claim to scan devices, access accounts, file applications, call services, or perform actions that you cannot actually perform.
Keep the answer accessible to people with limited reading skills. Avoid jargon. Do not promise a guaranteed solution.`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return json({ error: "ORIGIN_NOT_ALLOWED", message: "This request is not allowed." }, 403);
      }
    } catch {
      return json({ error: "INVALID_ORIGIN", message: "This request is not allowed." }, 403);
    }
  }
  if (!env.AI || typeof env.AI.run !== "function") {
    return json({ error: "AI_SERVICE_NOT_CONFIGURED", message: "AI service is not connected yet." }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "INVALID_JSON", message: "Please send a valid question." }, 400);
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  const language = ["hi-IN", "en-US", "hne-IN"].includes(body.language) ? body.language : "hi-IN";
  if (!question) return json({ error: "EMPTY_QUESTION", message: "Please type or speak your question." }, 400);
  if (question.length > MAX_QUESTION_LENGTH) {
    return json({ error: "QUESTION_TOO_LONG", message: "Please keep your question under 700 characters." }, 413);
  }

  const languageName = language === "en-US" ? "English" : language === "hne-IN" ? "simple Chhattisgarhi" : "Hindi";
  try {
    const result = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Answer in ${languageName}. User's question: ${question}` }
      ],
      max_tokens: 420,
      temperature: 0.25
    });

    const answer = typeof result?.response === "string"
      ? result.response.trim()
      : typeof result?.choices?.[0]?.message?.content === "string"
        ? result.choices[0].message.content.trim()
        : "";

    if (!answer) return json({ error: "EMPTY_AI_RESPONSE", message: "I could not prepare an answer. Please try again." }, 502);
    return json({ answer, language });
  } catch {
    return json({ error: "AI_REQUEST_FAILED", message: "The help service is temporarily unavailable. Please try again later." }, 502);
  }
}

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "allow": "POST, OPTIONS" } });
  }
  if (context.request.method !== "POST") {
    return json({ error: "METHOD_NOT_ALLOWED", message: "Use POST for questions." }, 405);
  }
  return onRequestPost(context);
}
