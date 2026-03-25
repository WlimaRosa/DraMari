/**
 * Vercel Serverless: avaliações via Google Places API (New).
 *
 * Variáveis de ambiente (painel do projeto):
 *   GOOGLE_MAPS_API_KEY — chave com "Places API (New)" ativada
 *   GOOGLE_PLACE_ID — Place ID do negócio (ex.: ChIJ...)
 *
 * @see https://developers.google.com/maps/documentation/places/web-service/place-details
 */

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const key = process.env.GOOGLE_MAPS_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!key || !placeId) {
    return res.status(503).json({
      error: "not_configured",
      message: "Defina GOOGLE_MAPS_API_KEY e GOOGLE_PLACE_ID no ambiente.",
      reviews: [],
    });
  }

  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;

  try {
    const r = await fetch(url, {
      headers: {
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "reviews,rating,userRatingCount,displayName",
      },
    });

    const text = await r.text();
    if (!r.ok) {
      return res.status(502).json({
        error: "places_api",
        status: r.status,
        details: text.slice(0, 500),
        reviews: [],
      });
    }

    const data = JSON.parse(text);
    const reviews = (data.reviews || []).map((rev) => ({
      author: rev.authorAttribution?.displayName || "Cliente",
      rating: typeof rev.rating === "number" ? rev.rating : 5,
      text: rev.text?.text || "",
      relativeTime: rev.relativePublishTimeDescription || "",
      photo: rev.authorAttribution?.photoUri || null,
    }));

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.status(200).json({
      rating: data.rating ?? null,
      userRatingCount: data.userRatingCount ?? null,
      placeName: data.displayName?.text || null,
      reviews,
    });
  } catch (e) {
    return res.status(500).json({
      error: "fetch_failed",
      message: String(e?.message || e),
      reviews: [],
    });
  }
}
