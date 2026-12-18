/**
 * Google Cloud Translation, used when the AI cannot translate (limit over). Needs "Cloud Translation API" switched on for
 * GOOGLE_TRANSLATE_API_KEY (or the maps key). Returns {english: translated}, or {} when it is not available.
 */
export const googleTranslate = async (texts, lang) => {
  const key = process.env.GOOGLE_TRANSLATE_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!key || !texts.length) return {};
  try {
    const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${key}`, {
      method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: texts.slice(0, 128), source: 'en', target: lang, format: 'text' }),
    });
    if (!r.ok) throw new Error(`Google Translate ${r.status}`);
    const out = (await r.json()).data?.translations || [];
    return Object.fromEntries(texts.slice(0, 128).map((t, i) => [t, out[i]?.translatedText]).filter(([, v]) => v));
  } catch (e) {
    console.error(e.message);
    return {};
  }
};
