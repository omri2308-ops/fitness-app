// ===== עבודה בלי אינטרנט =====
// כשיש אינטרנט - טוענים את הגרסה החדשה ושומרים עותק.
// כשאין (או שהקליטה איטית מ-4 שניות) - משתמשים בעותק השמור.
// הבקשות לענן (Supabase) לא עוברות פה - הן תמיד ישירות לשרת.
const CACHE = "fitness-app-v10";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).hostname.endsWith("supabase.co")) return;
  e.respondWith(networkFirst(e.request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const timeout = new Promise((_, reject) => setTimeout(() => reject("timeout"), 4000));
    const response = await Promise.race([fetch(request), timeout]);
    if (response && (response.ok || response.type === "opaque")) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw err;
  }
}
