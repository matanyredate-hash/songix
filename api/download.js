export default async function handler(req, res) {
  const { url, name } = req.query;
  if (!url) return res.status(400).json({ error: 'חסר קישור' });

  let parsed;
  try {
    parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(400).json({ error: 'פרוטוקול לא תקין' });
    }
  } catch {
    return res.status(400).json({ error: 'קישור לא תקין' });
  }

  try {
    const upstream = await fetch(parsed.href);
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: 'שרת המקור החזיר שגיאה ' + upstream.status });
    }

    const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
    const rawName = (name || 'songix-audio.mp3').replace(/[^a-zA-Z0-9._\-\u0590-\u05FF ]/g, '').trim() || 'songix-audio.mp3';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(rawName)}"`);

    const arrayBuffer = await upstream.arrayBuffer();
    res.status(200).send(Buffer.from(arrayBuffer));
  } catch {
    res.status(500).json({ error: 'הורדת הקובץ נכשלה' });
  }
}
