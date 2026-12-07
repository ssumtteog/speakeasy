// Supabase Edge Function: get-bar-photo
// Fetches real venue interior/exterior photos for Korean whisky bars via Google Places API (New)
// Required Supabase Secret: GOOGLE_PLACES_API_KEY (falls back to GEMINI_API_KEY if Places API is enabled on the same Google Cloud key)

export { };

interface DenoLike {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
}

const denoRuntime = (globalThis as unknown as { Deno: DenoLike }).Deno;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

interface CachedPhoto {
  photoUrl: string | null;
  attribution: string;
  expiresAt: number;
}

const photoCache = new Map<string, CachedPhoto>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours in-memory cache

interface PlacePhotoItem {
  name?: string;
  widthPx?: number;
  heightPx?: number;
  authorAttributions?: Array<{ displayName?: string }>;
}

interface SearchTextResponse {
  places?: Array<{
    id?: string;
    displayName?: { text?: string };
    photos?: PlacePhotoItem[];
  }>;
}

async function fetchRealBarPhoto(
  apiKey: string,
  query: string,
  lat: number | null,
  lng: number | null,
  maxWidth: number,
): Promise<{ photoUrl: string | null; attribution: string; error?: string; status?: number }> {
  const searchBody: Record<string, unknown> = {
    textQuery: query,
    languageCode: "ko",
    regionCode: "KR",
    maxResultCount: 3,
  };

  if (lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)) {
    searchBody.locationBias = {
      circle: {
        center: { latitude: lat, longitude: lng },
        radius: 1800.0,
      },
    };
  }

  const searchRes = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "places.id,places.displayName,places.photos",
    },
    body: JSON.stringify(searchBody),
  });

  if (!searchRes.ok) {
    const errText = await searchRes.text().catch(() => "");
    return {
      photoUrl: null,
      attribution: "",
      status: searchRes.status,
      error: `Places search failed (${searchRes.status}): ${errText.slice(0, 200)}`,
    };
  }

  const data = (await searchRes.json()) as SearchTextResponse;
  const places = Array.isArray(data.places) ? data.places : [];
  const allPhotos: PlacePhotoItem[] = [];
  for (const place of places) {
    if (Array.isArray(place.photos) && place.photos.length > 0) {
      allPhotos.push(...place.photos);
      break;
    }
  }

  if (allPhotos.length === 0) {
    return { photoUrl: null, attribution: "" };
  }

  // Prefer horizontal landscape interior photos so cards & hero banners crop cleanly
  const bestPhoto =
    allPhotos.find((p) => (p.widthPx || 0) >= (p.heightPx || 0) && typeof p.name === "string") ||
    allPhotos.find((p) => typeof p.name === "string");

  if (!bestPhoto || !bestPhoto.name) {
    return { photoUrl: null, attribution: "" };
  }

  const safeWidth = Math.max(320, Math.min(1200, Math.round(maxWidth || 800)));
  const mediaUrl = `https://places.googleapis.com/v1/${bestPhoto.name}/media?maxWidthPx=${safeWidth}&skipHttpRedirect=true&key=${encodeURIComponent(apiKey)}`;
  const mediaRes = await fetch(mediaUrl, { method: "GET" });

  if (!mediaRes.ok) {
    const errText = await mediaRes.text().catch(() => "");
    return {
      photoUrl: null,
      attribution: "",
      status: mediaRes.status,
      error: `Places media failed (${mediaRes.status}): ${errText.slice(0, 200)}`,
    };
  }

  const mediaJson = (await mediaRes.json()) as { photoUri?: string };
  const photoUrl = typeof mediaJson.photoUri === "string" ? mediaJson.photoUri : null;
  const attribution =
    (bestPhoto.authorAttributions && bestPhoto.authorAttributions[0] && bestPhoto.authorAttributions[0].displayName) ||
    "";

  return { photoUrl, attribution };
}

denoRuntime.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  const apiKey =
    denoRuntime.env.get("GOOGLE_PLACES_API_KEY") ||
    denoRuntime.env.get("GEMINI_API_KEY");

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "GOOGLE_PLACES_API_KEY secret is not configured in Supabase." }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  }

  try {
    let barId = "";
    let query = "";
    let lat: number | null = null;
    let lng: number | null = null;
    let maxWidth = 800;

    if (req.method === "POST") {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      barId = String(body.barId || "").trim();
      query = String(body.query || "").trim();
      if (body.lat !== undefined && body.lat !== null) lat = Number(body.lat);
      if (body.lng !== undefined && body.lng !== null) lng = Number(body.lng);
      if (body.maxWidth !== undefined) maxWidth = Number(body.maxWidth) || 800;
    } else {
      const u = new URL(req.url);
      barId = String(u.searchParams.get("barId") || "").trim();
      query = String(u.searchParams.get("query") || "").trim();
      const latStr = u.searchParams.get("lat");
      const lngStr = u.searchParams.get("lng");
      if (latStr !== null && latStr !== "") lat = Number(latStr);
      if (lngStr !== null && lngStr !== "") lng = Number(lngStr);
      maxWidth = Number(u.searchParams.get("maxWidth")) || 800;
    }

    if (!query) {
      return new Response(JSON.stringify({ error: "Missing query parameter" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const cacheKey = `${barId || query.toLowerCase()}@${Math.round(maxWidth / 100) * 100}`;
    const cached = photoCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return new Response(
        JSON.stringify({ barId, photoUrl: cached.photoUrl, attribution: cached.attribution, cached: true }),
        {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": "application/json",
            "Cache-Control": "public, max-age=21600",
          },
        },
      );
    }

    const result = await fetchRealBarPhoto(apiKey, query, lat, lng, maxWidth);
    if (result.error) {
      return new Response(
        JSON.stringify({ barId, photoUrl: null, error: result.error }),
        {
          status: result.status === 403 ? 403 : 502,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        },
      );
    }

    photoCache.set(cacheKey, {
      photoUrl: result.photoUrl,
      attribution: result.attribution,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return new Response(
      JSON.stringify({ barId, photoUrl: result.photoUrl, attribution: result.attribution, cached: false }),
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=21600",
        },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Failed to fetch bar photo", detail: String(err) }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  }
});
