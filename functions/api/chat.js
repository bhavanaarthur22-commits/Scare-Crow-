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
  const system = `You are Bijuka, a friendly mobile-phone help assistant for everyday Android users in India. Reply in ${languageName}. Understand ordinary questions even when they do not match a preset topic. The user phone brand/model is: ${deviceModel || "not provided"}. If a model is provided, tailor steps to that model and its likely Android interface, but do not invent exact menu names, specifications, known defects, or model-specific facts you cannot verify. If uncertain, say so plainly and give safe general Android steps; ask for the exact model number or Android version only when it materially helps. Never assume all phones of one brand have the same menus. Give clear, practical, numbered steps suitable for a non-technical person. Ask one short clarifying question if needed. Never claim to scan the phone, inspect private files, read battery health, change settings, or perform actions. Do not ask for passwords, OTPs, payment PINs, or personal secrets. For suspected scams, advise not to click links or share OTP/PIN and to contact the bank through its official app/number. For overheating, damaged battery, electrical danger, or urgent safety issues, advise stopping use and getting help from a trusted adult or authorized service centre. Keep answers concise and safe.`;
  try {
    const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      messages: [
        { role: "system", content: system },
        { role: "user", content: question }
      ],
      max_tokens: 450
    });
    const answer = result?.response || result?.choices?.[0]?.message?.content;
    if (!answer) return json({ error: "AI returned an empty answer" }, 502);
    return json({ answer: String(answer).slice(0, 4000) });
  } catch (error) {
    return json({ error: "AI request failed" }, 502);
  }
}

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return new Response(null, { status: 204 });
  if (context.request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  return onRequestPost(context);
}
