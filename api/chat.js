    return res.status(500).json({
      error: "Unable to connect to Gemini. Please try again."
    });
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "JARVIS is not configured. Add GEMINI_API_KEY in Vercel."
    });
  }

  const { message, language } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please enter a message."
    });
  }

  if (message.length > 4000) {
    return res.status(400).json({
      error: "Message is too long."
    });
  }

  const languageNames = {
    "en-IN": "English",
    "hi-IN": "Hindi",
    "mr-IN": "Marathi"
  };

  const replyLanguage = languageNames[language] || "English";

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `You are JARVIS, a helpful, intelligent personal AI assistant.
              Reply in ${replyLanguage}.
              Keep answers clear, friendly and useful.
              Help with questions, coding, writing, calculations and explanations.`
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: message.trim() }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1000
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);

      return res.status(response.status).json({
        error: data?.error?.message || "Gemini request failed."
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n")
      .trim();

    if (!answer) {
      return res.status(502).json({
        error: "Gemini returned no response. Please try again."
      });
    }

    return res.status(200).json({
      reply: answer
    });

  } catch (error) {
    console.error("JARVIS backend error:", error);

    return res.status(500).json({
      error: "Unable to connect to Gemini. Please try again."
    });
  }
}
