const COOKIE = "secrets_admin";
const SESSION_SECONDS = 8 * 60 * 60;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MANIFEST_KEY = "catalogue/manifest.json";
const PRODUCTS_KEY = "catalogue/products.json";

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}
function safeEqual(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
async function signature(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
  return Array.from(sig, b => b.toString(16).padStart(2, "0")).join("");
}
async function isAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const raw = request.headers.get("Cookie") || "";
  const match = raw.split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="));
  if (!match) return false;
  const token = decodeURIComponent(match.slice(COOKIE.length + 1));
  const [expiry, sig] = token.split(".");
  if (!expiry || !sig || !/^\d+$/.test(expiry) || Number(expiry) < Math.floor(Date.now() / 1000)) return false;
  return safeEqual(sig, await signature(env.ADMIN_PASSWORD, expiry));
}
function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}
async function getManifest(env) {
  const object = await env.IMAGES.get(MANIFEST_KEY);
  if (!object) return {};
  try { return await object.json(); } catch { return {}; }
}
async function serveImage(key, env) {
  const object = await env.IMAGES.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(object.body, { headers });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const siteAssets = { "/": ["site/index.html", "text/html; charset=utf-8"], "/index.html": ["site/index.html", "text/html; charset=utf-8"], "/styles.css": ["site/styles.css", "text/css; charset=utf-8"], "/script.js": ["site/script.js", "text/javascript; charset=utf-8"] };
    if (siteAssets[url.pathname] && request.method === "GET") {
      const [key, type] = siteAssets[url.pathname];
      const object = await env.IMAGES.get(key);
      if (!object) return new Response("Site asset not found", { status: 404 });
      return new Response(object.body, { headers: { "Content-Type": type, "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" } });
    }
    if (url.pathname === "/admin" || url.pathname === "/admin/" || url.pathname === "/admin.html") {
      const adminPage = await env.IMAGES.get("site/admin.html");
      if (adminPage) return new Response(adminPage.body, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
      return new Response("Admin page is being configured", { status: 503 });
    }
    if (url.pathname === "/med-life-london-logo.jpg" && request.method === "GET") {
      return serveImage("med-life-london-logo.jpg", env);
    }
    if (url.pathname.startsWith("/images/products/") && request.method === "GET") {
      const key = url.pathname.slice(1);
      if (!/^images\/products\/\d+\.(jpg|png|webp|gif)$/.test(key)) return new Response("Not found", { status: 404 });
      return serveImage(key, env);
    }
    if (url.pathname === "/api/session" && request.method === "GET") {
      return json({ authenticated: await isAdmin(request, env), configured: Boolean(env.ADMIN_PASSWORD) });
    }
    if (url.pathname === "/api/login" && request.method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403);
      if (!env.ADMIN_PASSWORD) return json({ error: "Admin password is not configured yet." }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
      if (!safeEqual(body.password || "", env.ADMIN_PASSWORD)) return json({ error: "Incorrect password" }, 401);
      const expiry = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
      const sig = await signature(env.ADMIN_PASSWORD, expiry);
      return json({ ok: true }, 200, { "Set-Cookie": COOKIE + "=" + encodeURIComponent(expiry + "." + sig) + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=" + SESSION_SECONDS });
    }
    if (url.pathname === "/api/logout" && request.method === "POST") {
      return json({ ok: true }, 200, { "Set-Cookie": COOKIE + "=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0" });
    }
    if (url.pathname === "/api/products" && request.method === "GET") {
      let products;
      const saved = await env.IMAGES.get(PRODUCTS_KEY);
      if (saved) { try { products = await saved.json(); } catch { products = null; } }
      if (!Array.isArray(products)) {
        const response = await env.ASSETS.fetch(new Request(new URL("/products.json", url)));
        if (!response.ok) return json({ error: "Catalogue unavailable" }, 502);
        products = await response.json();
      }
      let changed = false;
      const usedCodes = new Set(products.map(p => String(p.code || "")).filter(Boolean));
      for (const product of products) {
        if (!/^#?\d{4}$/.test(String(product.code || ""))) {
          let code;
          do { code = "#" + String(1000 + Math.floor(Math.random() * 9000)); } while (usedCodes.has(code));
          product.code = code; usedCodes.add(code); changed = true;
        } else product.code = String(product.code).startsWith("#") ? String(product.code) : "#" + product.code;
      }
      if (changed || !saved) await env.IMAGES.put(PRODUCTS_KEY, JSON.stringify(products), { httpMetadata: { contentType: "application/json; charset=utf-8", cacheControl: "no-store" } });
      const manifest = await getManifest(env);
      for (const product of products) {
        if (manifest[String(product.id)]) product.image = manifest[String(product.id)];
      }
      return json(products, 200, { "Cache-Control": "no-store" });
    }
    if (url.pathname === "/api/products" && request.method === "PUT") {
      if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403);
      if (!(await isAdmin(request, env))) return json({ error: "Please sign in again." }, 401);
      let products;
      try { products = await request.json(); } catch { return json({ error: "Invalid catalogue data." }, 400); }
      if (!Array.isArray(products) || products.length > 1000) return json({ error: "Invalid product list." }, 400);
      const clean = [];
      const ids = new Set();
      const codes = new Set();
      for (const p of products) {
        const id = Number(p.id), name = String(p.name || "").trim(), category = String(p.category || "").trim();
        const priceEUR = Number(p.priceEUR);
        const code = String(p.code || "");
        if (!/^#\\d{4}$/.test(code) || codes.has(code)) return json({ error: "Product codes must be unique four-digit codes." }, 400);
        codes.add(code);
        if (!Number.isSafeInteger(id) || id < 1 || ids.has(id) || !name || name.length > 180 || !category || category.length > 80 || !Number.isFinite(priceEUR) || priceEUR < 0 || priceEUR > 1000000) return json({ error: "Check product IDs, names, categories and prices." }, 400);
        ids.add(id);
        clean.push({ id, code, name, category, priceEUR, description: String(p.description || "").slice(0, 2000), image: String(p.image || ""), source: String(p.source || "") });
      }
      clean.sort((a,b) => a.id-b.id);
      await env.IMAGES.put(PRODUCTS_KEY, JSON.stringify(clean), { httpMetadata: { contentType: "application/json; charset=utf-8", cacheControl: "no-store" } });
      return json({ ok: true, count: clean.length });
    }
    if (url.pathname === "/api/upload" && request.method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403);
      if (!(await isAdmin(request, env))) return json({ error: "Please sign in again." }, 401);
      let form;
      try { form = await request.formData(); } catch { return json({ error: "Invalid upload" }, 400); }
      const productId = String(form.get("productId") || "");
      const file = form.get("image");
      if (!/^\d{1,6}$/.test(productId) || !file || typeof file.arrayBuffer !== "function") return json({ error: "Choose a product and image." }, 400);
      if (file.size < 1 || file.size > MAX_IMAGE_BYTES) return json({ error: "Image must be 10 MB or smaller." }, 413);
      const types = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
      const ext = types[file.type];
      if (!ext) return json({ error: "Use JPG, PNG, WEBP or GIF." }, 415);
      const key = "images/products/" + productId + "." + ext;
      const previous = await getManifest(env);
      const oldUrl = previous[productId];
      await env.IMAGES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" } });
      previous[productId] = "/" + key + "?v=" + Date.now();
      await env.IMAGES.put(MANIFEST_KEY, JSON.stringify(previous), { httpMetadata: { contentType: "application/json" } });
      if (oldUrl && oldUrl !== previous[productId]) {
        const oldKey = String(oldUrl).replace(/^\//, "");
        if (/^images\/products\/\d+\.(jpg|png|webp|gif)$/.test(oldKey)) await env.IMAGES.delete(oldKey);
      }
      return json({ ok: true, productId, image: previous[productId] });
    }
    return env.ASSETS.fetch(request);
  },
};
