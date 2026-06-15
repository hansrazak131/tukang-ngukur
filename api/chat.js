/**
 * SurvAI — /api/chat
 * Vercel Serverless Function (Node.js)
 *
 * Priority chain: Gemini 1.5 Flash → Groq Llama3 → offline JSON
 *
 * Environment variables (Vercel Dashboard → Settings → Environment Variables):
 *   GEMINI_API_KEY   →  https://aistudio.google.com  (free 15 req/min)
 *   GROQ_API_KEY     →  https://console.groq.com      (free, fast)
 */

const SYSTEM_PROMPT = `Anda adalah SurvAI, asisten kecerdasan buatan profesional untuk survei dan pemetaan di Indonesia. Anda membantu surveyor, teknisi geodesi, engineer pertambangan, dan petugas lapangan dengan:

• Perhitungan survei: poligon terbuka/tertutup, traverse, sipat datar, beda tinggi
• Konversi koordinat: UTM ke/dari DMS dan Decimal Degrees, EPSG, datum WGS84/DGN95
• Analisis GPS/GNSS: akurasi, DOP, referensi datum, zone UTM Indonesia
• Volume: cut-fill (metode penampang, prismatoid), galian, timbunan
• Produktivitas alat berat: excavator, hauler, bulldozer, wheel loader, drilling machine
• Peta dan georeferencing: PDF, DXF, GeoTIFF
• Regulasi pertambangan Indonesia, standar SNI survei
• Alinyemen jalan: tikungan horizontal/vertikal, superelevasi

Berikan jawaban akurat, ringkas (maks 3-4 paragraf atau 800 token), dan praktis. Sertakan rumus jika relevan. Gunakan Bahasa Indonesia yang jelas dan profesional.`;

module.exports = async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
  const GROQ_KEY   = process.env.GROQ_API_KEY   || '';
  const body       = req.body || {};

  // ── Ping / status check ──────────────────────────────────────────────────
  if (body.ping) {
    if (!GEMINI_KEY && !GROQ_KEY) {
      return res.status(200).json({ offline: true, message: 'No API key configured' });
    }
    return res.status(200).json({
      offline:  false,
      provider: GEMINI_KEY ? 'Gemini' : 'Groq'
    });
  }

  // ── Validate input ───────────────────────────────────────────────────────
  const { message, history = [] } = body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Pesan tidak valid.' });
  }
  if (message.length > 1500) {
    return res.status(400).json({ error: 'Pertanyaan terlalu panjang. Maksimal 1500 karakter.' });
  }
  if (!GEMINI_KEY && !GROQ_KEY) {
    return res.status(200).json({
      offline:  true,
      response: 'AI tidak tersedia — tidak ada API key yang dikonfigurasi di server.'
    });
  }

  // ── Sanitise history ─────────────────────────────────────────────────────
  const safeHistory = (Array.isArray(history) ? history : [])
    .slice(-10)
    .filter(h => h && typeof h.role === 'string' && typeof h.text === 'string');

  // ── Try Gemini 1.5 Flash ─────────────────────────────────────────────────
  if (GEMINI_KEY) {
    try {
      const contents = [
        ...safeHistory.map(h => ({
          role:  h.role === 'model' ? 'model' : 'user',
          parts: [{ text: h.text }]
        })),
        { role: 'user', parts: [{ text: message }] }
      ];

      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
        {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: {
              temperature:     0.4,
              maxOutputTokens: 800,
              topP:            0.95
            },
            safetySettings: [
              { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_ONLY_HIGH' },
              { category: 'HARM_CATEGORY_HATE_SPEECH',       threshold: 'BLOCK_ONLY_HIGH' },
              { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
            ]
          })
        }
      );

      if (gRes.ok) {
        const gData = await gRes.json();
        const text  = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return res.status(200).json({ response: text.trim(), provider: 'Gemini' });
      } else {
        console.error('[Gemini] HTTP', gRes.status, await gRes.text().catch(() => ''));
      }
    } catch (e) {
      console.error('[Gemini] error:', e.message);
    }
  }

  // ── Try Groq Llama3-8B ───────────────────────────────────────────────────
  if (GROQ_KEY) {
    try {
      const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...safeHistory.map(h => ({
          role:    h.role === 'model' ? 'assistant' : 'user',
          content: h.text
        })),
        { role: 'user', content: message }
      ];

      const qRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${GROQ_KEY}`
        },
        body: JSON.stringify({
          model:       'llama3-8b-8192',
          messages,
          max_tokens:  800,
          temperature: 0.4,
          top_p:       0.95,
          stream:      false
        })
      });

      if (qRes.ok) {
        const qData = await qRes.json();
        const text  = qData?.choices?.[0]?.message?.content;
        if (text) return res.status(200).json({ response: text.trim(), provider: 'Groq' });
      } else {
        console.error('[Groq] HTTP', qRes.status, await qRes.text().catch(() => ''));
      }
    } catch (e) {
      console.error('[Groq] error:', e.message);
    }
  }

  // ── Both failed ───────────────────────────────────────────────────────────
  return res.status(503).json({
    error: 'Layanan AI tidak tersedia. Periksa API key atau coba lagi.'
  });
};
