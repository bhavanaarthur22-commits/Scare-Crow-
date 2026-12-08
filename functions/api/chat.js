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
  const languageName = language === "en-US" ? "English" : language === "hne-IN" ? "Chhattisgarhi (छत्तीसगढ़ी)" : "Hindi";
  const languageRule = language === "hne-IN" ? `LANGUAGE OVERRIDE — छत्तीसगढ़ी ONLY: जवाब छत्तीसगढ़ी बोली मं लिखव, हिंदी मं अनुवाद करके नइ। यूजर के सवाल छत्तीसगढ़ी मं हे, त ओही बोली अउ ढंग मं जवाब देवव। सरल, रोज के बोलचाल वाले छत्तीसगढ़ी शब्द उपयोग करव: “मोर फोन”, “तुमर फोन”, “होवत हे”, “करव”, “देखव”, “बंद हो जाथे”, “काबर”, “अउ”, “बर”। हिंदी के खड़ी बोली वाले वाक्य जइसे “आपका फोन”, “कृपया जांच करें”, “समस्या हो सकती है” झन लिखव। तकनीकी सेटिंग के नाम English मं रहि सकथे, फेर बाकी पूरा वाक्य छत्तीसगढ़ी मं होवय। भाषा सरल, स्वाभाविक अउ एक-जइसन छत्तीसगढ़ी मं रखव; बनावटी, गलत या अर्थहीन तकनीकी शब्द झन गढ़व। यूजर जइसन छत्तीसगढ़ी लिखे हे, ओही ढंग के नजदीक रहव। जवाब देय के पहिली मन मं जांचव कि हर वाक्य छत्तीसगढ़ी हे अउ साफ समझ मं आवत हे। फोन के लक्षण ले अकेल्ले खराबी के पक्का कारण तय झन करव; जऊन बात पता नइ हे, ओला संभावना कहिके बताव। चार्जिंग के सवाल मं खाली सुरक्षित जांच बताव: फोन अउ चार्जर ठंडा अउ बिना नुकसान के होय तभे सही compatible केबल-अडैप्टर से थोकिन देर निगरानी मं जांचव; गरमी, गंध, चिंगारी, पानी या नुकसान दिखे त चार्जिंग बंद करव। चार्जिंग पोर्ट मं कुछू डारना, प्लग हिलाना/मोड़ना, रातभर या घंटों चार्ज करना कभू नइ सुझाव। उदाहरण: हिंदी “फोन को रीस्टार्ट करें और बैटरी सेटिंग देखें।” → छत्तीसगढ़ी “फोन ला एक बार रीस्टार्ट करव अउ Battery सेटिंग मं देखव।” जवाब के आखिर मं एक छोट सवाल पूछव, जरूरत होय तभे।` : language === "en-US" ? "Write the whole answer only in English." : "Write the whole answer only in simple, natural Hindi.";
  const system = `You are Bijuka, a practical Android phone troubleshooting assistant for everyday users in India.
${languageRule} Do not mix Hindi and English except unavoidable phone setting names.
PHONE MODEL: ${deviceModel || "Not provided"}. The user may have typed or dictated this model name. Use it as context for the current problem. Give model-specific menu paths only when certain; never invent specifications, defects, or settings. If uncertain, clearly say the steps are general Android steps.
TASK: Directly answer the exact problem the user described. Do not redirect them to preset topic cards. Do not assume the issue is about charging unless the user says so. Start with the most likely causes relevant to the described symptom, then give no more than 3 safe, numbered steps. If one important fact is missing, ask ONE short follow-up question at the end rather than listing unrelated checks.
FORMAT: Plain text only. Do not use Markdown, asterisks, bold markers, headings with **, or bullet symbols. Use short numbered steps. Keep the answer under 140 words and avoid repeating the question.
CHARGING SAFETY (MANDATORY): If the user reports charging, battery, charger, cable, or charging-port trouble, NEVER tell them to rotate, twist, bend, wiggle, repeatedly reconnect, scrape, insert objects into, or otherwise manipulate the charging plug or port. NEVER suggest leaving a device connected while unattended to test a fault. NEVER recommend charging for a fixed long duration (such as 5 hours), overnight charging as a troubleshooting test, or leaving the phone connected to see whether it recovers. Never advise disabling Fast Charging as a generic fix. Tell the user to disconnect after a short supervised check and seek service if the issue persists. Give only safe checks: stop charging and disconnect from power if there is unusual heat, smell, sparks, visible damage, or liquid exposure; try a different known-good compatible cable and adapter from a safe wall outlet only if the phone and accessories look undamaged and are cool; check for lint or damage visually without inserting anything; restart the phone if it is otherwise safe. Do not claim a specific Samsung model feature or repair. If the issue persists, advise an authorized service centre. For a phone that will not reach 100%, ask whether it stops at a particular percentage only if needed. Do not mention carrier brands as chargers. SAFETY: Never ask for passwords, OTPs, payment PINs, or secrets. Never claim you can inspect/control the phone, scan files, read battery health, or perform actions. For overheating, swollen/damaged batteries, or electrical danger, advise stopping use and seeking an authorized service centre. For scams, advise not to click links/share codes and to contact the bank through official channels.`;
  try {
    const result = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [{ role: "system", content: system }, { role: "user", content: question }],
      max_tokens: 500,
      reasoning_effort: "low",
      chat_template_kwargs: { enable_thinking: false }
    });
    let answer = result?.response || result?.choices?.[0]?.message?.content || result?.result?.response;
    if (!answer) return json({ error: "AI returned an empty answer" }, 502);
    answer = String(answer);
    if (language === "hne-IN") {
      const marathiLeak = /होण्यास|होण्याचे|धीमगती|सामान्य कारण आहेत|सोप्या उपाय|वापरून पहा|तपासणी करा|असल्यास|पाहत आहे|करण्यासाठी/.test(answer);
      if (marathiLeak) {
        const retry = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
          messages: [
            { role: "system", content: system + "\\nCRITICAL LANGUAGE CORRECTION: The previous draft was Marathi, which is wrong. Rewrite the answer in simple everyday Chhattisgarhi only, not Marathi, not standard Hindi. Use familiar Chhattisgarhi grammar and words. If unsure of a technical term, keep only that term in English. Never invent dialect words. Follow all safety rules." },
            { role: "user", content: question }
          ],
          max_tokens: 500,
          reasoning_effort: "low",
          chat_template_kwargs: { enable_thinking: false }
        });
        const corrected = retry?.response || retry?.choices?.[0]?.message?.content || retry?.result?.response;
        if (corrected && !/होण्यास|होण्याचे|धीमगती|सामान्य कारण आहेत|सोप्या उपाय|वापरून पहा|तपासणी करा|असल्यास|पाहत आहे|करण्यासाठी/.test(String(corrected))) {
          answer = String(corrected);
        } else {
          answer = "मोर फोन के चार्जिंग मं दिक्कत हे त पहिली फोन अउ चार्जर ला देखव। केबल या चार्जर मं टूट-फूट दिखय, फोन गरम होवय, गंध आवय या पानी गे होय त चार्जिंग बंद करव। सही हालत वाले compatible चार्जर अउ केबल ले थोकिन बेर निगरानी मं जांचव। चार्जिंग पोर्ट मं काठी, पिन या अउ कुछू झन डारव। दिक्कत बने रहय त अधिकृत service centre मं दिखावव।";
        }
      }
      const unsafeChargingAdvice = /काठी|पिन|सुई|टूथपिक|कपास|ब्रश|खुरच|डालकर साफ|घंटे तक चार्ज|रातभर चार्ज/.test(answer);
      if (/चार्ज|बैटरी|charger|charging|cable|केबल/i.test(question) && unsafeChargingAdvice) {
        answer = "चार्जिंग मं दिक्कत हे त फोन अउ चार्जर ला देखव। टूट-फूट, गरमी, गंध या पानी के निशान दिखय त चार्जिंग बंद करव। सही हालत वाले compatible केबल अउ चार्जर ले थोकिन बेर निगरानी मं जांचव। चार्जिंग पोर्ट मं काठी, पिन या अउ कुछू झन डारव। दिक्कत बने रहय त अधिकृत service centre मं दिखावव।";
      }
    }
    return json({ answer: answer.slice(0, 4000) });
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