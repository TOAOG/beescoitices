import { createServerFn } from "@tanstack/react-start";

export const translateTexts = createServerFn({ method: "POST" })
  .inputValidator((input: { texts: string[]; target: string }) => {
    if (!input || !Array.isArray(input.texts)) throw new Error("Invalid payload");
    if (typeof input.target !== "string") throw new Error("Invalid target");
    return { texts: input.texts.slice(0, 120).map(String), target: input.target };
  })
  .handler(async ({ data }) => {
    if (data.texts.length === 0) return { translations: [] as string[] };
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) return { translations: data.texts };

    const langName = data.target === "en" ? "English" : "Portuguese (Brazil)";
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content:
              `You are a translation engine for a bakery/sweets website. Translate each input string to ${langName}. Keep emojis, punctuation, brand names (e.g. "Beescoitices") and proper nouns unchanged. Do not add explanations. Reply ONLY with a JSON array of strings, same length and order as the input array.`,
          },
          { role: "user", content: JSON.stringify(data.texts) },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Translation failed (${res.status}): ${body.slice(0, 200)}`);
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = json.choices?.[0]?.message?.content ?? "";
    const cleaned = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return { translations: data.texts };
    }
    if (!Array.isArray(parsed) || parsed.length !== data.texts.length) {
      return { translations: data.texts };
    }
    return { translations: parsed.map((v, i) => (typeof v === "string" ? v : data.texts[i])) };
  });
