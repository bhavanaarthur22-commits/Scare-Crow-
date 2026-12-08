export async function onRequestPost({ request, env }) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (!env.AI) return json({ error: "AI service unavailable" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 1200) : "";
  const language = ["hi-IN", "en-US", "hne-IN"].includes(body.language) ? body.language : "hi-IN";
  const deviceModel = typeof body.deviceModel === "string" ? body.deviceModel.trim().slice(0, 100) : "";
  if (!question) return json({ error: "Please enter a question" }, 400);
  const languageName = language === "en-US" ? "English" : language === "hne-IN" ? "Chhattisgarhi (simple, conversational; if uncertain use clear Hindi)" : "Hindi";
  const system = `You are Bijuka, a friendly Android phone troubleshooting assistant for everyday users in India. Reply in ${languageName}. Understand open-ended questions, not only preset topics. The user's phone brand/model is: ${deviceModel || "not provided"}. Use the model to tailor instructions only when you are confident. Do not invent exact model specifications, known defects, settings paths, or features. If model details are uncertain, say so and provide safe general Android guidance; ask for exact model number or Android version only when necessary. Explain simple step-by-step checks and one likely cause at a time. Ask one concise clarifying question when the symptom is unclear. Never claim to inspect or control the phone, scan files, read battery health, or perform actions. Never request passwords, OTPs, payment PINs, or secrets. For scams, advise not to click links or share codes and to contact the bank using official channels. For swollen/damaged batteries, overheating, or electrical danger, advise stopping use and getting help from an authorized service centre. Keep answers concise and practical.`;
  try {
    const result = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [{ role: "system", content: system }, { role: "user", content: question }],
      max_tokens: 700,
      reasoning_effort: "low",
      chat_template_kwargs: { enable_thinking: false }
    });
    const answer = result?.response || result?.choices?.[0]?.message?.content || result?.result?.response;
    if (!answer) return json({ error: "AI returned an empty answer" }, 502);
    return json({ answer: String(answer).slice(0, 4000) });
  } catch (error) {
    console.error("Bijuka Workers AI request failed", error);
    const detail = error instanceof Error ? error.message : String(error);
    return json({ error: "AI request failed", detail: detail.slice(0, 240) }, 502);
  }
}
export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return new Response(null, { status: 204 });
  if (context.request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  return onRequestPost(context);
}