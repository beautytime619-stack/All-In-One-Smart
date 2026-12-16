export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on Vercel.' });
  }

  try {
    const { message, history = [] } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const safeHistory = Array.isArray(history) ? history : [];

    const contents = [
      ...safeHistory
        .filter(
          (item) =>
            item &&
            typeof item.text === 'string' &&
            item.text.trim() &&
            (item.role === 'user' || item.role === 'assistant')
        )
        .slice(-8)
        .map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.text }]
        })),
      {
        role: 'user',
        parts: [{ text: message.trim() }]
      }
    ];

    const systemInstruction =
      'You are Smart Assistant inside All In One Smart. Be clear, warm, helpful, and structured. Always reply in the same language or script the user uses (including Roman Urdu, Urdu, English, Sindhi, Punjabi, Arabic, or any other language). Keep responses practical and easy to read.';

    const models = ['gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-2.0-flash'];
    let lastError = 'Gemini API request failed.';

    for (const modelName of models) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemInstruction }]
            },
            contents
          })
        });

        const data = await response.json();

        if (response.ok) {
          const reply =
            data?.candidates?.[0]?.content?.parts
              ?.map((part) => part.text || '')
              .join('')
              .trim() || 'I could not generate a response right now.';

          return res.status(200).json({ reply, model: modelName });
        }

        lastError = data?.error?.message || lastError;
      } catch (modelErr) {
        lastError = modelErr?.message || lastError;
      }
    }

    return res.status(502).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Unexpected server error.' });
  }
}
