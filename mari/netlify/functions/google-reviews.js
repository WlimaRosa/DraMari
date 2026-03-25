/**
 * Netlify Functions — mesma lógica que api/google-reviews.js (Vercel).
 * Configure GOOGLE_MAPS_API_KEY e GOOGLE_PLACE_ID no painel Netlify.
 */

exports.handler = async function () {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!key || !placeId) {
    return {
      statusCode: 503,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "not_configured",
        message: "Defina GOOGLE_MAPS_API_KEY e GOOGLE_PLACE_ID no ambiente.",
        reviews: [],
      }),
    };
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
      return {
        statusCode: 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "places_api",
          status: r.status,
          details: text.slice(0, 500),
          reviews: [],
        }),
      };
    }

    const data = JSON.parse(text);
    const reviews = (data.reviews || []).map((rev) => ({
      author: rev.authorAttribution && rev.authorAttribution.displayName ? rev.authorAttribution.displayName : "Cliente",
      rating: typeof rev.rating === "number" ? rev.rating : 5,
      text: rev.text && rev.text.text ? rev.text.text : "",
      relativeTime: rev.relativePublishTimeDescription || "",
      photo: rev.authorAttribution && rev.authorAttribution.photoUri ? rev.authorAttribution.photoUri : null,
    }));

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=3600",
      },
      body: JSON.stringify({
        rating: data.rating != null ? data.rating : null,
        userRatingCount: data.userRatingCount != null ? data.userRatingCount : null,
        placeName: data.displayName && data.displayName.text ? data.displayName.text : null,
        reviews,
      }),
    };
  } catch (e) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "fetch_failed",
        message: String(e && e.message ? e.message : e),
        reviews: [],
      }),
    };
  }
};
