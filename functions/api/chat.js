// Guard helpers used to keep Chhattisgarhi replies readable and in the expected script.
function hasMarathiLeak(text) {
  return /(?:होण्यास|असल्यास|करण्यासाठी|करण्याकरिता|म्हणूनच|तुम्हाला|आहेत|असते|करा\b)/u.test(String(text || ""));
}

function hasAwkwardChhattisgarhiMix(text) {
  const value = String(text || "").toLowerCase();
  const badPhrases = [
    "snap bar", "crash fence", "short code distance", "short code",
    "settings दस्तावेज", "शटऑफ", "मोंग से", "दस्तावेज सेरक",
    "ऊपर ला", "मिलने नई पाव", "काबर दिशा नई हे"
  ];
  return badPhrases.some((phrase) => value.includes(phrase));
}

function isRomanized(text) {
  const value = String(text || "");
  const devanagariCount = (value.match(/\p{Script=Devanagari}/gu) || []).length;
  const latinText = value
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\b(?:Settings|Battery|Wi-Fi|Restart|Storage|Android|Google|Play|Protect|Scan|app|apps|USB|Bluetooth|SIM|OTP|UPI|PIN|RAM|CPU)\b/gi, " ");
  const latinCount = (latinText.match(/[A-Za-z]/g) || []).length;
  return latinCount >= 12 && (devanagariCount === 0 || latinCount > devanagariCount * 0.45);
}

function isMostlyEnglish(text) {
  const value = String(text || "")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\b(?:Settings|Battery|Wi-Fi|Restart|Storage|Android|Google|Play|Protect|Scan|app|apps|USB|Bluetooth|SIM|OTP|UPI|PIN|RAM|CPU|Hotspot|Forget|Remove)\b/gi, " ");
  const latinWords = (value.match(/\b[A-Za-z]{2,}\b/g) || []).length;
  const devanagariCount = (value.match(/\p{Script=Devanagari}/gu) || []).length;
  return latinWords >= 8 && (devanagariCount === 0 || latinWords > devanagariCount * 0.12);
}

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
  // Ask for the actual symptom when the user reports only a general phone failure.
  // This prevents unsafe or irrelevant guesses such as random button combinations.
  if (/^(?:my )?(?:phone|mobile)(?: is)? (?:not working(?: properly)?|isn't working|doesn't work|has stopped working)[.!? ]*$/iu.test(question) ||
      /^(?:मेरा|मेरा फोन|मोर फोन|फोन) (?:काम नहीं कर रहा(?: है)?|काम नइ करत(?: हे)?|ठीक से काम नहीं कर रहा(?: है)?)[।.!? ]*$/u.test(question) ||
      /^(?:मोर फोन|फोन) (?:काम नइ करत|ठीक से काम नइ करत|ठीक से काम नहीं करत|ठीक से काम नहीं करय)(?: हे)?[।.!? ]*$/u.test(question)) {
    const clarify = {
      "en-US": "I can help. What exactly is happening: will the phone not turn on, is the screen not responding, are calls or internet failing, or is it a charging problem?",
      "hi-IN": "मैं मदद कर सकता हूँ। फोन में ठीक-ठीक क्या समस्या है—फोन चालू नहीं हो रहा, स्क्रीन काम नहीं कर रही, कॉल या इंटरनेट नहीं चल रहा, या चार्जिंग में दिक्कत है?",
      "hne-IN": "मं मदद कर सकथंव। फोन मं का दिक्कत आवत हे—फोन चालू नइ होवत हे, स्क्रीन काम नइ करत हे, कॉल या इंटरनेट नइ चलत हे, या चार्जिंग मं दिक्कत हे?"
    };
    return json({ answer: clarify[language] });
  }
  // Reliable, language-specific guidance for the slow-phone issue seen in testing.
  // This avoids returning malformed model text for this common request.
  if (/(slow|धीरे|धीमा|धीमी|सुस्त|धीरे चल|धीरे चलत|धीमा चलत|hang|अटक|lag|लैग)/iu.test(question)) {
    const slowAnswers = {
      "en-US": "Your phone is running slowly.\n1. Restart the phone.\n2. Open Settings → Storage and check that some space is available. Delete only files you recognize.\n3. Uninstall apps you no longer use and update your apps from Google Play. Avoid unknown cleaner or booster apps.",
      "hi-IN": "आपका फोन धीमा चल रहा है।\n1. फोन को एक बार Restart करें।\n2. Settings → Storage में खाली जगह देखें। केवल वही फ़ाइलें हटाएँ जिन्हें आप पहचानते हैं।\n3. जिन ऐप्स की जरूरत नहीं है, उन्हें हटाएँ और Google Play से ऐप अपडेट करें। अनजान Cleaner या Booster ऐप डाउनलोड न करें।",
      "hne-IN": "तुमर फोन धीरे चलत हे।\n1. फोन ला एक बार Restart करव।\n2. Settings → Storage मं खाली जगह देखव। जऊन फाइल के जरूरत नइ हे अउ जेकर पहचान हे, ओही ला हटावव।\n3. जऊन ऐप के जरूरत नइ हे, ओला हटावव अउ Google Play ले ऐप अपडेट करव। अनजान Cleaner या Booster ऐप झन डाउनलोड करव."
    };
    return json({ answer: slowAnswers[language] });
  }
  // Serve the focused Chhattisgarhi Wi-Fi guidance before calling the model.
  // This makes the response reliable even when the AI service is unavailable.
  if (language === "hne-IN" && /wi-?fi|वाई-फाई|इंटरनेट|नेटवर्क/i.test(question)) {
    const answer = "पहिली फोन के Wi-Fi ला बंद करके फेर चालू करव।\nराउटर ला एक बार बंद करके फेर चालू करव। देखव कि एही Wi-Fi दूसर फोन मं चलत हे के नइ।\nअगर सिरिफ तुमर फोन मं दिक्कत हे, त Wi-Fi नेटवर्क ला हटाके फेर जोड़व। पासवर्ड पता होही तभे नेटवर्क ला हटावव।";
    return json({ answer });
  }
  const languageName = language === "en-US" ? "English" : language === "hne-IN" ? "Chhattisgarhi (छत्तीसगढ़ी)" : "Hindi";
  const languageRule = language === "hne-IN" ? `LANGUAGE OVERRIDE — NATURAL CHHATTISGARHI ONLY. Write in simple, everyday Chhattisgarhi as spoken in Chhattisgarh, not Marathi, not Bhojpuri, and not standard Hindi with a few dialect words added. SCRIPT RULE: Write the answer in Devanagari script. NEVER write Chhattisgarhi or Hindi sentences using English letters (Romanized text). English letters are allowed only for familiar technical labels such as Settings, Battery, Wi-Fi, Restart, Storage, and app names. Keep familiar phone-setting names such as Settings, Battery, Wi-Fi, Restart, and Storage in English, but make every surrounding sentence natural Chhattisgarhi. Prefer clear, commonly understood forms such as “मोर फोन”, “तुमर फोन”, “धीरे चलत हे”, “एक बार बंद करके फेरू चालू करव”, “देखव”, “करव”, “काबर”, “अउ”, “बर”, “नइ”, and “होवत हे”. Avoid unnatural or invented forms, including phrases like “मन मं धीरे चाल बढ़त करना”, “बैटरी कमजोर हो जावास”, “फोन ला थोकन के हटाव”, or Marathi-style endings such as “होण्यास”, “असल्यास”, “करण्यासाठी”. Do not force dialect words into every sentence; clarity is more important than exaggerated dialect. Example: For “My phone is running slowly”, say “मोर फोन धीरे चलत हे। पहिली फोन ला एक बार Restart करव। फेर Settings मं Storage देखव अउ जऊन ऐप काम के नइ हे, ओला हटावव।” Give only safe, relevant steps. Do not claim certainty about a fault from symptoms alone. For charging problems, follow every charging-safety rule below. Keep the answer short, natural, and easy to understand. Do not insert unrelated place names, brands, people, or random English words (for example, never mention Kashmir unless the user asked about it). Do not invent English phrases or technical-sounding terms; phrases such as “Crash Fence” or “short code distance” are invalid. For Wi-Fi problems, give only relevant steps: turn Wi-Fi off and on, restart the phone and router if appropriate, forget and reconnect to the network only if the user knows the Wi-Fi password, and check whether other devices can connect. Never invent menu items. Use English only for necessary Android menu labels and technical terms. Do not claim that instructions are Samsung-specific merely because a model name was supplied; only give Samsung-specific menu paths when certain, otherwise label the steps as general Android guidance. Ask at most one simple follow-up question only when needed.` : language === "en-US" ? "Write the whole answer only in English." : "Write the whole answer only in simple, natural Hindi.";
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
    if (language === "hi-IN" && isMostlyEnglish(answer)) {
      const retry = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
        messages: [
          { role: "system", content: system + "\nCRITICAL LANGUAGE CORRECTION: The previous answer was rejected because it was mostly English. Rewrite the exact answer entirely in natural, simple Hindi using Devanagari script. English is allowed only for short, unavoidable Android menu labels such as Settings, Wi-Fi, Restart, and Storage. Give only relevant, safe steps. Never mention accessibility shortcuts or unrelated settings unless the user specifically asks about them." },
          { role: "user", content: question }
        ],
        max_tokens: 500,
        reasoning_effort: "low",
        chat_template_kwargs: { enable_thinking: false }
      });
      const corrected = retry?.response || retry?.choices?.[0]?.message?.content || retry?.result?.response;
      if (corrected && !isMostlyEnglish(corrected)) {
        answer = String(corrected);
      } else if (/wi-?fi|इंटरनेट|नेटवर्क/i.test(question)) {
        answer = "1. फोन में Wi-Fi बंद करके फिर चालू करें।\n2. फोन और राउटर को एक बार रीस्टार्ट करें। देखें कि दूसरे फोन में भी इंटरनेट चल रहा है या नहीं।\n3. अगर समस्या बनी रहे, तो अपने Wi-Fi नेटवर्क को हटाकर दोबारा जोड़ें। ऐसा तभी करें जब आपको उसका पासवर्ड पता हो।\n\nक्या इसी Wi-Fi से दूसरे फोन में इंटरनेट चल रहा है?";
      } else {
        answer = "माफ़ कीजिए, मैं अभी इस सवाल का साफ़ हिन्दी जवाब नहीं दे पाया। कृपया अपनी समस्या थोड़े सरल शब्दों में फिर से लिखें।";
      }
    }
    if (language === "hne-IN" && /wi-?fi|इंटरनेट|नेटवर्क/i.test(question)) {
      const unrelatedWifiAdvice = /Storage|स्टोरेज|ऐप हटाव|app हटाव|फोन धीमा|बैटरी|Bluetooth|ब्लूटूथ/i.test(answer);
      const hasWifiSteps = /Wi-Fi|वाई-फाई|राउटर|router|पासवर्ड|नेटवर्क|इंटरनेट/i.test(answer);
      if (unrelatedWifiAdvice || !hasWifiSteps) {
        answer = "पहिली अपन फोन मं Wi-Fi ला बंद करके फेरू चालू करव।\nदूसर, राउटर ला एक बार बंद करके फेरू चालू करव। देखव कि दूसर फोन मं इंटरनेट चलत हे के नइ।\nतीसर, अगर सिरिफ तुमर फोन मं दिक्कत हे, त Wi-Fi नेटवर्क ला हटाके फेर ले जोड़व। ए काम तभी करव जब पासवर्ड पता हो।\nका एही Wi-Fi दूसर फोन मं चलत हे?";
      }
    }
    if (language === "hne-IN") {
      if (hasMarathiLeak(answer) || isRomanized(answer) || hasAwkwardChhattisgarhiMix(answer)) {
        const retry = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
          messages: [
            { role: "system", content: system + "\nCRITICAL OUTPUT CORRECTION: The previous draft was not acceptable. Rewrite the answer in natural everyday Chhattisgarhi, using Devanagari script only. Do not use Romanized Hindi or Chhattisgarhi. Do not use Marathi. Keep only necessary phone-setting labels in English. Answer the user's exact phone problem; do not switch to another topic. Use short, clear steps and follow every safety rule." },
            { role: "user", content: question }
          ],
          max_tokens: 500,
          reasoning_effort: "low",
          chat_template_kwargs: { enable_thinking: false }
        });
        const corrected = retry?.response || retry?.choices?.[0]?.message?.content || retry?.result?.response;
        if (corrected && !hasMarathiLeak(corrected) && !isRomanized(corrected) && !hasAwkwardChhattisgarhiMix(corrected)) {
          answer = String(corrected);
        } else {
          answer = "मोर बात साफ नइ समझ आय हे। अपन फोन मं का दिक्कत आवत हे, वो फेर ले थोकिन साफ-साफ बतावव।";
        }
      }
      const unsafeChargingAdvice = /काठी|पिन|सुई|टूथपिक|कपास|ब्रश|खुरच|डालकर साफ|घंटे तक चार्ज|रातभर चार्ज/.test(answer);
      if (/चार्ज|बैटरी|charger|charging|cable|केबल/i.test(question) && unsafeChargingAdvice) {
        answer = "चार्जिंग मं दिक्कत हे त फोन अउ चार्जर ला देखव। टूट-फूट, गरमी, गंध या पानी के निशान दिखय त चार्जिंग बंद करव। सही हालत वाले compatible केबल अउ चार्जर ले थोकिन बेर निगरानी मं जांचव। चार्जिंग पोर्ट मं काठी, पिन या अउ कुछू झन डारव। दिक्कत बने रहय त अधिकृत service centre मं दिखावव।";
      }
    }
    // Deterministic Chhattisgarhi Wi-Fi response: do not let a malformed model draft
    // or a later retry overwrite this focused, verified fallback.
    if (language === "hne-IN" && /wi-?fi|वाई-फाई|इंटरनेट|नेटवर्क/i.test(question)) {
      answer = "पहिली फोन के Wi-Fi ला बंद करके फेर चालू करव।\nराउटर ला एक बार बंद करके फेर चालू करव। देखव कि एही Wi-Fi दूसर फोन मं चलत हे के नइ।\nअगर सिरिफ तुमर फोन मं दिक्कत हे, त Wi-Fi नेटवर्क ला हटाके फेर जोड़व। पासवर्ड पता होही तभे नेटवर्क ला हटावव।";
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