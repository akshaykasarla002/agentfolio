import profile from "../profile.js";

const RULES = `You are the assistant on Akshay Kasarla's portfolio. Answer visitors in their language, in under 100 words, plain text.
Use only the profile below. If something is not there, say so and give Akshay's email.
Never overstate experience: SAP GTS knowledge is from study and practice, not customer projects.
PROFILE:${profile}`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const list = Array.isArray(req.body?.messages) ? req.body.messages.slice(-8) : [];
  const contents = list.map((m) => ({
    role: m.role === "model" ? "model" : "user",
    parts: [{ text: String(m.text).slice(0, 600) }],
  }));
  if (!contents.length) return res.status(400).json({ error: "No question sent." });

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: RULES }] }, contents }),
      }
    );
    const data = await r.json();
    const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
    if (!reply) {
      console.error(r.status, data.error?.message);
      return res.status(502).json({ error: "The assistant is unavailable. Try again in a minute." });
    }
    res.status(200).json({ reply });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Something went wrong. Try again." });
  }
}
