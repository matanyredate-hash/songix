export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: "חיפוש התוצאות עדיין לא הופעל. נדרש מפתח YouTube Data API." });
  const { q, videoId } = req.query;
  try {
    let ids = [];
    if (videoId) ids = [videoId];
    else if (q) {
      const search = new URL("https://www.googleapis.com/youtube/v3/search");
      search.searchParams.set("part", "snippet");
      search.searchParams.set("type", "video");
      search.searchParams.set("maxResults", "12");
      search.searchParams.set("q", q);
      search.searchParams.set("key", key);
      const sr = await fetch(search);
      const sd = await sr.json();
      if (!sr.ok) return res.status(sr.status).json({ error: sd.error?.message || "YouTube API error" });
      ids = (sd.items || []).map(x => x.id?.videoId).filter(Boolean);
    } else return res.status(400).json({ error: "יש להזין שם שיר או מזהה סרטון." });
    if (!ids.length) return res.status(200).json({ items: [] });
    const details = new URL("https://www.googleapis.com/youtube/v3/videos");
    details.searchParams.set("part", "snippet,contentDetails");
    details.searchParams.set("id", ids.join(","));
    details.searchParams.set("key", key);
    const dr = await fetch(details);
    const dd = await dr.json();
    if (!dr.ok) return res.status(dr.status).json({ error: dd.error?.message || "YouTube API error" });
    const items = (dd.items || []).map(v => ({
      id: v.id,
      title: v.snippet?.title || "",
      channelTitle: v.snippet?.channelTitle || "",
      thumbnail: v.snippet?.thumbnails?.high?.url || v.snippet?.thumbnails?.medium?.url || "",
      duration: v.contentDetails?.duration || ""
    }));
    return res.status(200).json({ items });
  } catch (error) {
    return res.status(500).json({ error: "שגיאה בחיפוש. נסה שוב." });
  }
}