export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "JARVIS backend is not configured yet. Add OPENAI_API_KEY in Vercel Environment Variables." });
  }

  const { message, language } = req.body || {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Please enter a message." });
  }
  if (message.length > 4000) {
    return res.status(400).json({ error: "Message is too long. Please keep it under 4,000 characters." });
  }

  const languageNames = {
    "en-IN": "English",
    "hi-IN": "Hindi",
    "mr-IN": "Marathi"
  };
  const replyLanguage = languageNames[language] || "English";

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        instructions: `You are JARVIS, a helpful, friendly AI assistant. Reply in ${replyLanguage}. Keep answers clear and useful. If the user writes in another language, still prefer ${replyLanguage} unless they ask otherwise.`,
        input: message,
        max_output_tokens: 700
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error:", data);
      return res.status(response.status).json({
        error: data?.error?.message || "OpenAI request failed."
      });
    }

    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n")
      .trim();

    return res.status(200).json({ reply: answer || "I couldn't generate a reply. Please try again." });
  } catch (error) {
    console.error("JARVIS backend error:", error);
    return res.status(500).json({ error: "Unable to reach the AI service. Please try again." });
  }
}