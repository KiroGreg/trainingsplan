const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default {
  async fetch(req) {
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
        status: 405,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    try {
      const { botToken, filePath } = await req.json();
      if (
        typeof botToken !== "string" ||
        !/^\d+:[A-Za-z0-9_-]{20,}$/.test(botToken.trim()) ||
        typeof filePath !== "string" ||
        !/^[A-Za-z0-9_./-]+$/.test(filePath.trim()) ||
        filePath.includes("..")
      ) {
        return new Response(JSON.stringify({ ok: false, error: "Invalid parameters" }), {
          status: 400,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
        });
      }

      const tgUrl = `https://api.telegram.org/file/bot${botToken.trim()}/${filePath.trim()}`;
      const upstream = await fetch(tgUrl);
      if (!upstream.ok) {
        return new Response(JSON.stringify({ ok: false, error: `Telegram HTTP ${upstream.status}` }), {
          status: upstream.status,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
        });
      }

      const text = await upstream.text();
      return new Response(text, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, error: String((err && err.message) || err) }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }
  }
};
