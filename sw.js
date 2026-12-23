/* SJPT 실전 연습 스튜디오 — Service Worker
   앱 셸 + 문제 데이터 + 오디오 40개를 미리 캐시해 오프라인에서도 바로 열린다.
   앱을 고칠 때는 CACHE_VERSION만 올리면 새 캐시로 교체된다. */
const CACHE_VERSION = "sjpt-pwa-v3";
const CORE_CACHE = CACHE_VERSION + "-core";
const AUDIO_CACHE = CACHE_VERSION + "-audio";

const CORE = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "questions.js",
  "bank.js",
  "art.js",
  "art2.js",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png"
];

const AUDIO = [
  "audio/beep_end.mp3",
  "audio/beep_start.mp3",
  "audio/beep_warn.mp3",
  "audio/end.mp3",
  "audio/intro_p1.mp3",
  "audio/intro_p2.mp3",
  "audio/intro_p3.mp3",
  "audio/intro_p4.mp3",
  "audio/intro_p5.mp3",
  "audio/intro_p6.mp3",
  "audio/intro_p7.mp3",
  "audio/orient.mp3",
  "audio/orient_mic.mp3",
  "audio/p1_q1.mp3",
  "audio/p1_q2.mp3",
  "audio/p1_q3.mp3",
  "audio/p1_q4.mp3",
  "audio/p2_q1.mp3",
  "audio/p2_q2.mp3",
  "audio/p2_q3.mp3",
  "audio/p2_q4.mp3",
  "audio/p3_q1.mp3",
  "audio/p3_q2.mp3",
  "audio/p3_q3.mp3",
  "audio/p3_q4.mp3",
  "audio/p3_q5.mp3",
  "audio/p4_q1.mp3",
  "audio/p4_q2.mp3",
  "audio/p4_q3.mp3",
  "audio/p4_q4.mp3",
  "audio/p4_q5.mp3",
  "audio/p5_q1.mp3",
  "audio/p5_q2.mp3",
  "audio/p5_q3.mp3",
  "audio/p5_q4.mp3",
  "audio/p6_q1.mp3",
  "audio/p6_q2.mp3",
  "audio/p6_q3.mp3",
  "audio/p7_q1.mp3",
  "audio/start.mp3"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const core = await caches.open(CORE_CACHE);
    // 하나가 404여도 전체 설치가 깨지지 않게 개별 add
    await Promise.all(CORE.map((url) => core.add(new Request(url, { cache: "reload" })).catch(() => {})));
    const audio = await caches.open(AUDIO_CACHE);
    // 오디오는 용량이 있으므로 10개씩 나눠 받는다
    for (let i = 0; i < AUDIO.length; i += 10) {
      await Promise.all(AUDIO.slice(i, i + 10).map((url) => audio.add(new Request(url, { cache: "reload" })).catch(() => {})));
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.indexOf(CACHE_VERSION) !== 0).map((k) => caches.delete(k)));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (e) {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isAudio(url) {
  return /\/audio\/.+\.mp3$/.test(url.pathname);
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok && res.status === 200) {
    const copy = res.clone();
    cache.put(request, copy).catch(() => {});
  }
  return res;
}

/* iOS Safari의 <audio>는 Range(bytes=0-1) 요청을 보내고 206이 아니면 재생하지 않는다.
   캐시에 받아 둔 mp3를 잘라 206 Partial Content로 돌려준다. */
async function rangeFromCache(request, cached) {
  const range = request.headers.get("range");
  if (!range) return cached;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m) return cached;
  let buf;
  try { buf = await cached.arrayBuffer(); } catch (e) { return cached; }
  const size = buf.byteLength;
  let start = m[1] === "" ? size - Number(m[2] || 0) : Number(m[1]);
  let end = m[1] === "" || m[2] === "" ? size - 1 : Number(m[2]);
  if (!Number.isFinite(start) || start < 0) start = 0;
  if (!Number.isFinite(end) || end >= size) end = size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  const slice = buf.slice(start, end + 1);
  const type = cached.headers.get("Content-Type") || "audio/mpeg";
  return new Response(slice, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": type,
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
      "Content-Length": String(slice.byteLength),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000"
    }
  });
}

async function audioResponse(request) {
  const cache = await caches.open(AUDIO_CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return rangeFromCache(request, hit);
  try {
    const res = await fetch(request);
    if (res && res.ok && res.status === 200) cache.put(request, res.clone()).catch(() => {});
    return res;
  } catch (e) {
    return new Response("", { status: 504 });
  }
}

async function networkFirst(request) {
  const cache = await caches.open(CORE_CACHE);
  try {
    const res = await fetch(request);
    if (res && res.ok) {
      const copy = res.clone();
      cache.put(request, copy).catch(() => {});
    }
    return res;
  } catch (e) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    const shell = await cache.match("index.html") || await cache.match("./");
    if (shell) return shell;
    return new Response("오프라인 상태입니다. 한 번 이상 앱을 열어 두면 오프라인에서도 열립니다.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  // 페이지 이동: 항상 최신을 시도하고, 실패하면 캐시된 앱 셸
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isAudio(url)) {
    event.respondWith(audioResponse(request));
    return;
  }

  // 해시가 없는 정적 자산은 stale-while-revalidate (빠르고, 다음 방문에 갱신)
  event.respondWith((async () => {
    const cache = await caches.open(CORE_CACHE);
    const hit = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request).then((res) => {
      if (res && res.ok) cache.put(request, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    return hit || (await network) || new Response("", { status: 504 });
  })());
});
