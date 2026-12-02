/**
 * SAFARI | سفاري — Cloudflare Worker API
 * واجهة برمجية آمنة لتحديث menu.json والصور المرفوعة في مستودع GitHub دون أي قاعدة بيانات.
 *
 * المتغيرات العامة (في wrangler.toml أو لوحة Cloudflare):
 *   GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH, MENU_FILE_PATH, UPLOADS_DIR, ALLOWED_ORIGINS
 *
 * الأسرار المحمية (Cloudflare Worker Secrets فقط):
 *   GITHUB_TOKEN, ADMIN_PASSWORD, SESSION_SECRET
 */

const TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 ساعة
const MAX_REQUEST_BYTES = 5.5 * 1024 * 1024; // 5.5 MB
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB لكل صورة

function normalizeOrigin(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function getCorsHeaders(request, env) {
  const origin = normalizeOrigin(request.headers.get("Origin"));
  const requestOrigin = normalizeOrigin(new URL(request.url).origin);

  const allowedList = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  // السماح دائماً بنفس الدومين (عند التشغيل عبر Cloudflare Pages Functions / Worker Route)
  const isSameOrigin = Boolean(origin && origin === requestOrigin);
  const isListed = Boolean(origin && allowedList.indexOf(origin) !== -1);

  if (!origin) {
    return { allowed: true, headers: {} };
  }
  if (!isSameOrigin && !isListed) {
    return { allowed: false, headers: {} };
  }

  return {
    allowed: true,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin"
    }
  };
}

function jsonResponse(payload, status, extraHeaders) {
  return new Response(JSON.stringify(payload), {
    status: status || 200,
    headers: Object.assign(
      {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      },
      extraHeaders || {}
    )
  });
}

function isConfigured(env) {
  const owner = String(env.GITHUB_OWNER || "").trim();
  const repo = String(env.GITHUB_REPO || "").trim();
  return Boolean(
    owner &&
      repo &&
      owner !== "YOUR_GITHUB_USERNAME" &&
      env.GITHUB_TOKEN &&
      env.ADMIN_PASSWORD &&
      env.SESSION_SECRET
  );
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const clean = String(base64 || "").replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toBase64Url(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str) {
  let padded = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  while (padded.length % 4 !== 0) padded += "=";
  return base64ToBytes(padded);
}

async function timingSafeEqualStrings(a, b) {
  const enc = new TextEncoder();
  const hashA = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(String(a || ""))));
  const hashB = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(String(b || ""))));
  let diff = 0;
  for (let i = 0; i < hashA.length; i++) {
    diff |= hashA[i] ^ hashB[i];
  }
  return diff === 0;
}

async function importHmacKey(secret) {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signSessionToken(secret) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    sub: "safary-admin",
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS
  };
  const enc = new TextEncoder();
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payloadB64)));
  return payloadB64 + "." + toBase64Url(sig);
}

async function verifySessionToken(token, secret) {
  if (!token || typeof token !== "string" || token.indexOf(".") === -1) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  try {
    const enc = new TextEncoder();
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(parts[1]);
    const valid = await crypto.subtle.verify("HMAC", key, sigBytes, enc.encode(parts[0]));
    if (!valid) return false;

    const payloadJson = new TextDecoder().decode(fromBase64Url(parts[0]));
    const payload = JSON.parse(payloadJson);
    const nowSec = Math.floor(Date.now() / 1000);
    return Boolean(payload && payload.sub === "safary-admin" && Number(payload.exp) > nowSec);
  } catch (e) {
    return false;
  }
}

function getBearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  if (auth.toLowerCase().indexOf("bearer ") !== 0) return "";
  return auth.slice(7).trim();
}

function isSafeImageRef(value) {
  if (!value) return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  if (/[\s"'();<>\\]/.test(trimmed)) return false;
  if (/^https:\/\/[^\s"'();<>]+$/i.test(trimmed)) return true;
  if (trimmed.indexOf("..") === -1 && /^[a-zA-Z0-9_\-./]+$/.test(trimmed)) return true;
  return false;
}

function validateAndNormalizeMenu(rawMenu) {
  if (!rawMenu || typeof rawMenu !== "object") {
    return { ok: false, error: "بيانات المنيو غير صالحة." };
  }
  const r = rawMenu.restaurant;
  if (!r || typeof r !== "object" || typeof r.nameAr !== "string" || typeof r.nameEn !== "string") {
    return { ok: false, error: "معلومات المطعم غير مكتملة." };
  }
  if (r.mapUrl && typeof r.mapUrl === "string" && r.mapUrl.trim() && !/^https?:\/\//i.test(r.mapUrl.trim())) {
    return { ok: false, error: "رابط الخريطة يجب أن يبدأ بـ https:// أو http://." };
  }
  if (!Array.isArray(rawMenu.categories) || rawMenu.categories.length === 0) {
    return { ok: false, error: "يجب أن يحتوي المنيو على تصنيف واحد على الأقل." };
  }
  if (!Array.isArray(rawMenu.meals)) {
    return { ok: false, error: "قائمة الوجبات غير صالحة." };
  }

  for (const field of [r.heroImage, r.logoImage, r.bgImage]) {
    if (!isSafeImageRef(field)) {
      return { ok: false, error: "مسار أو صيغة إحدى صور المطعم غير صالحة." };
    }
  }

  const categories = [];
  for (let i = 0; i < rawMenu.categories.length; i++) {
    const c = rawMenu.categories[i];
    if (!c || typeof c.id !== "string" || typeof c.name !== "string" || !c.name.trim()) {
      return { ok: false, error: "بيانات أحد التصنيفات غير مكتملة." };
    }
    if (!isSafeImageRef(c.image)) {
      return { ok: false, error: "صيغة صورة التصنيف غير صالحة." };
    }
    categories.push({
      id: c.id.trim(),
      name: c.name.trim(),
      image: c.image || "",
      order: i + 1
    });
  }

  const meals = [];
  for (let j = 0; j < rawMenu.meals.length; j++) {
    const m = rawMenu.meals[j];
    const priceNum = Number(m && m.price);
    if (
      !m ||
      typeof m.id !== "string" ||
      typeof m.name !== "string" ||
      !m.name.trim() ||
      typeof m.categoryId !== "string" ||
      isNaN(priceNum) ||
      priceNum < 0
    ) {
      return { ok: false, error: "بيانات إحدى الوجبات غير صالحة." };
    }
    if (!isSafeImageRef(m.image)) {
      return { ok: false, error: "صيغة صورة الوجبة غير صالحة." };
    }
    meals.push({
      id: m.id.trim(),
      name: m.name.trim(),
      description: String(m.description || "").trim(),
      price: priceNum,
      categoryId: m.categoryId.trim(),
      image: m.image || "",
      visible: m.visible !== false,
      featured: m.featured === true,
      order: j + 1
    });
  }

  return {
    ok: true,
    menu: {
      restaurant: r,
      categories,
      meals
    }
  };
}

async function githubFetch(env, path, options) {
  const owner = encodeURIComponent(String(env.GITHUB_OWNER).trim());
  const repo = encodeURIComponent(String(env.GITHUB_REPO).trim());
  const url = "https://api.github.com/repos/" + owner + "/" + repo + path;
  const res = await fetch(
    url,
    Object.assign({}, options || {}, {
      headers: Object.assign(
        {
          Authorization: "Bearer " + env.GITHUB_TOKEN,
          Accept: "application/vnd.github+json",
          "User-Agent": "Safary-Menu-Worker/1.0",
          "X-GitHub-Api-Version": "2022-11-28"
        },
        (options && options.headers) || {}
      )
    })
  );

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    data = { raw: text };
  }

  if (!res.ok) {
    const msg = (data && data.message) || "GitHub API HTTP " + res.status;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function extractUploadAndPrepareTree(env, menu) {
  const uploadsDir = String(env.UPLOADS_DIR || "assets/images/uploads").replace(/^\/+|\/+$/g, "");
  const pendingUploads = new Map(); // repoPath -> base64 string

  async function processField(src, prefix) {
    if (typeof src !== "string") return src;
    const match = src.match(/^data:image\/(webp|jpeg|jpg|png);base64,(.+)$/i);
    if (!match) return src;

    const mimeExt = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
    const b64 = match[2];
    const approxBytes = Math.floor((b64.length * 3) / 4);
    if (approxBytes > MAX_IMAGE_BYTES) {
      throw new Error("حجم إحدى الصور المرفوعة يتجاوز الحد المسموح (1.5 ميجابايت).");
    }

    const bytes = base64ToBytes(b64);
    const hashBuf = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    let hex = "";
    for (let i = 0; i < 6; i++) {
      hex += hashBuf[i].toString(16).padStart(2, "0");
    }
    const safePrefix = String(prefix || "img").replace(/[^a-zA-Z0-9_-]/g, "");
    const outPath = uploadsDir + "/" + safePrefix + "-" + hex + "." + mimeExt;
    if (!pendingUploads.has(outPath)) {
      pendingUploads.set(outPath, bytesToBase64(bytes));
    }
    return outPath;
  }

  const cloneMenu = JSON.parse(JSON.stringify(menu));
  cloneMenu.restaurant.heroImage = await processField(cloneMenu.restaurant.heroImage, "hero");
  cloneMenu.restaurant.logoImage = await processField(cloneMenu.restaurant.logoImage, "logo");
  cloneMenu.restaurant.bgImage = await processField(cloneMenu.restaurant.bgImage, "bg");

  for (let i = 0; i < cloneMenu.categories.length; i++) {
    cloneMenu.categories[i].image = await processField(cloneMenu.categories[i].image, "cat");
  }
  for (let j = 0; j < cloneMenu.meals.length; j++) {
    cloneMenu.meals[j].image = await processField(cloneMenu.meals[j].image, "meal");
  }

  return { cleanMenu: cloneMenu, pendingUploads };
}

async function readMenuFromGitHub(env) {
  const branch = String(env.GITHUB_BRANCH || "main").trim();
  const filePath = String(env.MENU_FILE_PATH || "menu.json").replace(/^\/+/, "");
  const encodedPath = filePath
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  const fileRes = await githubFetch(
    env,
    "/contents/" + encodedPath + "?ref=" + encodeURIComponent(branch),
    { method: "GET" }
  );

  if (!fileRes || !fileRes.content) {
    throw new Error("ملف menu.json غير موجود في المستودع.");
  }

  const bytes = base64ToBytes(fileRes.content);
  const text = new TextDecoder("utf-8").decode(bytes);
  return JSON.parse(text);
}

async function commitMenuToGitHub(env, rawMenu) {
  const branch = String(env.GITHUB_BRANCH || "main").trim();
  const filePath = String(env.MENU_FILE_PATH || "menu.json").replace(/^\/+/, "");

  const { cleanMenu, pendingUploads } = await extractUploadAndPrepareTree(env, rawMenu);
  const menuJsonText = JSON.stringify(cleanMenu, null, 2) + "\n";
  const menuBytes = new TextEncoder().encode(menuJsonText);
  const menuB64 = bytesToBase64(menuBytes);

  // 1. جلب آخر Commit للفرع
  const refData = await githubFetch(env, "/git/ref/heads/" + encodeURIComponent(branch), {
    method: "GET"
  });
  const headSha = refData.object.sha;

  const commitData = await githubFetch(env, "/git/commits/" + headSha, {
    method: "GET"
  });
  const baseTreeSha = commitData.tree.sha;

  // 2. إنشاء Blobs للصور الجديدة + ملف menu.json
  const treeEntries = [];

  for (const [uploadPath, imgBase64] of pendingUploads.entries()) {
    const imgBlob = await githubFetch(env, "/git/blobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: imgBase64, encoding: "base64" })
    });
    treeEntries.push({
      path: uploadPath,
      mode: "100644",
      type: "blob",
      sha: imgBlob.sha
    });
  }

  const menuBlob = await githubFetch(env, "/git/blobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: menuB64, encoding: "base64" })
  });
  treeEntries.push({
    path: filePath,
    mode: "100644",
    type: "blob",
    sha: menuBlob.sha
  });

  // 3. إنشاء Tree جديد ثم Commit واحد ذري ثم تحديث الفرع
  const newTree = await githubFetch(env, "/git/trees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeEntries
    })
  });

  const newCommit = await githubFetch(env, "/git/commits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: "Update menu.json via SAFARI Admin",
      tree: newTree.sha,
      parents: [headSha]
    })
  });

  await githubFetch(env, "/git/refs/heads/" + encodeURIComponent(branch), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sha: newCommit.sha,
      force: false
    })
  });

  return {
    commitSha: newCommit.sha,
    menu: cleanMenu
  };
}

export default {
  async fetch(request, env) {
    const cors = getCorsHeaders(request, env);
    if (!cors.allowed) {
      return jsonResponse({ error: "Origin not allowed" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors.headers });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";

    // فحص الجاهزية (لا يكشف أي أسرار)
    if (pathname === "/api/health" && request.method === "GET") {
      return jsonResponse({ ok: true, configured: isConfigured(env) }, 200, cors.headers);
    }

    if (!isConfigured(env)) {
      return jsonResponse(
        {
          error: "إعدادات أو أسرار Cloudflare Worker غير مكتملة بعد.",
          configured: false
        },
        503,
        cors.headers
      );
    }

    // تسجيل الدخول باستخدام كلمة مرور لوحة الإدارة الحالية + إرجاع توكن موقع HMAC
    if (pathname === "/api/auth/login" && request.method === "POST") {
      try {
        const bodyText = await request.text();
        if (bodyText.length > 4096) {
          return jsonResponse({ error: "حجم الطلب غير مسموح" }, 413, cors.headers);
        }
        const body = JSON.parse(bodyText || "{}");
        const password = typeof body.password === "string" ? body.password : "";

        const valid = await timingSafeEqualStrings(password, env.ADMIN_PASSWORD);
        if (!valid) {
          return jsonResponse({ error: "الرمز غير صحيح" }, 401, cors.headers);
        }

        const token = await signSessionToken(env.SESSION_SECRET);
        return jsonResponse(
          { ok: true, token, expiresIn: TOKEN_TTL_SECONDS },
          200,
          cors.headers
        );
      } catch (err) {
        return jsonResponse({ error: "طلب غير صالح" }, 400, cors.headers);
      }
    }

    // كافة مسارات المنيو محمية بتوكن الجلسة الموقع
    if (pathname === "/api/menu") {
      const token = getBearerToken(request);
      const isAuthorized = await verifySessionToken(token, env.SESSION_SECRET);
      if (!isAuthorized) {
        return jsonResponse(
          { error: "انتهت الجلسة أو الطلب غير مصرح به. يرجى تسجيل الدخول مجدداً." },
          401,
          cors.headers
        );
      }

      if (request.method === "GET") {
        try {
          const menu = await readMenuFromGitHub(env);
          return jsonResponse({ ok: true, menu }, 200, cors.headers);
        } catch (err) {
          return jsonResponse(
            { error: "تعذر قراءة menu.json من GitHub: " + err.message },
            502,
            cors.headers
          );
        }
      }

      if (request.method === "PUT" || request.method === "POST") {
        try {
          const contentLength = Number(request.headers.get("Content-Length") || 0);
          if (contentLength > MAX_REQUEST_BYTES) {
            return jsonResponse({ error: "حجم البيانات يتجاوز الحد المسموح." }, 413, cors.headers);
          }

          const rawText = await request.text();
          if (rawText.length > MAX_REQUEST_BYTES) {
            return jsonResponse({ error: "حجم البيانات يتجاوز الحد المسموح." }, 413, cors.headers);
          }

          const parsed = JSON.parse(rawText || "{}");
          const check = validateAndNormalizeMenu(parsed.menu || parsed);
          if (!check.ok) {
            return jsonResponse({ error: check.error }, 400, cors.headers);
          }

          const result = await commitMenuToGitHub(env, check.menu);
          return jsonResponse(
            {
              ok: true,
              commitSha: result.commitSha,
              menu: result.menu
            },
            200,
            cors.headers
          );
        } catch (err) {
          return jsonResponse(
            { error: "فشل الحفظ إلى GitHub: " + (err && err.message ? err.message : "خطأ غير متوقع") },
            502,
            cors.headers
          );
        }
      }

      return jsonResponse({ error: "Method not allowed" }, 405, cors.headers);
    }

    return jsonResponse({ error: "Not found" }, 404, cors.headers);
  }
};
