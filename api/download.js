export default async function handler(req, res) {
  const { id, url, title } = req.query;
  const safeName = (title || 'songix-audio')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim() || 'songix-audio';

  // אם יש שרת חיצוני (למשל Render) שמטפל בהורדה לפי id
  const externalBase = process.env.DOWNLOAD_API_BASE;
  if (id && externalBase) {
    const target = `${externalBase.replace(/\/+$/, '')}/download?id=${encodeURIComponent(id)}&title=${encodeURIComponent(safeName)}`;
    return res.redirect(307, target);
  }

  // אם נשלח קישור אודיו ישיר (לא YouTube)
  if (url) {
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
        return res.status(upstream.status).json({ error: `שרת המקור החזיר ${upstream.status}` });
      }
      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(safeName)}.mp3"`);
      return res.status(200).send(buf);
    } catch {
      return res.status(502).json({ error: 'נכשלה משיכת הקובץ מהמקור' });
    }
  }

  return res.status(400).json({
    error: 'חסר קישור או שרת הורדה (הגדר DOWNLOAD_API_BASE ב-Vercel עבור הורדה לפי id).'
  });
}
