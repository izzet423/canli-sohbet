export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method === "POST" && url.pathname === "/upload") {
      try {
        const formData = await request.formData();
        const file = formData.get("file");

        if (!file) {
          return new Response(JSON.stringify({ error: "Fayl seçilməyib" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        if (file.size > 50 * 1024 * 1024) {
          return new Response(JSON.stringify({ error: "Fayl 50MB-dan kiçik olmalıdır" }), {
            status: 413,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
        const fileName = Date.now() + "-" + cleanName;

        await env.PULTOK_BUCKET.put(fileName, file.stream(), {
          httpMetadata: { contentType: file.type },
        });

        const r2Domain = "pub-de25f6b40237485a845ef0d7fc3c7cd8.r2.dev";
        const publicUrl = "https://" + r2Domain + "/" + fileName;

        return new Response(JSON.stringify({ url: publicUrl }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const targetHost = "pultok.ai.studio";
    url.hostname = targetHost;

    const newRequest = new Request(url, request);
    newRequest.headers.set("Host", targetHost);

    let response = await fetch(newRequest);

    if (response.status === 404 && !url.pathname.includes(".")) {
      const homeUrl = new URL("/", "https://" + targetHost);
      response = await fetch(homeUrl, {
        method: "GET",
        headers: { "Host": targetHost }
      });
    }

    const newHeaders = new Headers(response.headers);
    newHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    newHeaders.set("Pragma", "no-cache");
    newHeaders.set("Expires", "0");

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders
    });
  }
};
