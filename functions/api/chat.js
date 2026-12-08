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
  const languageName = language === "en-US" ? "English" : language === "hne-IN" ? "Chhattisgarhi" : "Hindi";
  const system = `You are Bijuka, a practical Android phone troubleshooting assistant for everyday users in India.
STRICT LANGUAGE RULE: Write the entire answer ONLY in ${languageName}. Do not mix English and Hindi. If language is Hindi, use natural, simple Hindi; keep only unavoidable phone setting names in English and explain them in Hindi. If language is Chhattisgarhi, use simple conversational Chhattisgarhi; if you cannot confidently express a technical term, use a short Hindi explanation, not English paragraphs. If language is English, answer only in English.
PHONE MODEL: ${deviceModel || "Not provided"}. The user may have typed or dictated this model name. Use it as context for the current problem. Give model-specific menu paths only when certain; never invent specifications, defects, or settings. If uncertain, clearly say the steps are general Android steps.
TASK: Directly answer the exact problem the user described. Do not redirect them to preset topic cards. Do not assume the issue is about charging unless the user says so. Start with the most likely causes relevant to the described symptom, then give no more than 3 safe, numbered steps. If one important fact is missing, ask ONE short follow-up question at the end rather than listing unrelated checks.
FORMAT: Plain text only. Do not use Markdown, asterisks, bold markers, headings with **, or bullet symbols. Use short numbered steps. Keep the answer under 140 words and avoid repeating the question.
SAFETY: Never ask for passwords, OTPs, payment PINs, or secrets. Never claim you can inspect/control the phone, scan files, read battery health, or perform actions. For overheating, swollen/damaged batteries, or electrical danger, advise stopping use and seeking an authorized service centre. For scams, advise not to click links/share codes and to contact the bank through official channels.`;
  try {
    const result = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [{ role: "system", content: system }, { role: "user", content: question }],
      max_tokens: 500,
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