const DB_LOCAL_KEY = "kucingmew_mongo_cache_v1";
const SESSION_KEY = "kucingmew_session_user_id";

const DEFAULT_DB = {
  users: [],
  posts: [
    {
      id: "post_welcome",
      type: "image",
      userId: "system_kucingmew",
      username: "kucingmew_official",
      name: "Admin KucingMew 🐾",
      avatar: "https://api.dicebear.com/9.x/adventurer/svg?seed=MewAdmin&backgroundColor=ffd5dc",
      image: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800&q=80",
      video: "",
      caption: "Selamat datang di KucingMew! Database MongoDB sudah aktif untuk semua perangkat 💕 #KucingMew",
      likes: [],
      comments: [],
      createdAt: Date.now()
    }
  ],
  globalChats: [
    {
      id: "gc_1",
      userId: "system_kucingmew",
      username: "kucingmew_official",
      name: "Admin KucingMew",
      avatar: "https://api.dicebear.com/9.x/adventurer/svg?seed=MewAdmin&backgroundColor=ffd5dc",
      text: "Halo semuanya! Database pusat sudah aktif. Yuk daftar & mulai ngobrol 🐱✨",
      replyTo: null,
      createdAt: Date.now()
    }
  ],
  privateChats: [],
  notifications: []
};

function safeClone(obj) {
  try {
    return structuredClone(obj);
  } catch (_) {
    return JSON.parse(JSON.stringify(obj));
  }
}

function normalizeDB(raw) {
  const base = safeClone(DEFAULT_DB);
  if (!raw || typeof raw !== "object") return base;
  return {
    users: Array.isArray(raw.users) ? raw.users : [],
    posts: Array.isArray(raw.posts) ? raw.posts : base.posts,
    globalChats: Array.isArray(raw.globalChats) ? raw.globalChats : base.globalChats,
    privateChats: Array.isArray(raw.privateChats) ? raw.privateChats : [],
    notifications: Array.isArray(raw.notifications) ? raw.notifications : []
  };
}

async function getDB() {
  try {
    const res = await fetch(`/api/db?t=${Date.now()}`, {
      method: "GET",
      cache: "no-store"
    });
    if (res.ok) {
      const data = await res.json();
      const normalized = normalizeDB(data);
      localStorage.setItem(DB_LOCAL_KEY, JSON.stringify(normalized));
      return normalized;
    }
  } catch (err) {
    console.error("Gagal mengambil data dari MongoDB:", err);
  }

  const cached = localStorage.getItem(DB_LOCAL_KEY);
  return cached ? normalizeDB(JSON.parse(cached)) : safeClone(DEFAULT_DB);
}

async function saveDB(db) {
  const normalized = normalizeDB(db);
  localStorage.setItem(DB_LOCAL_KEY, JSON.stringify(normalized));

  try {
    const res = await fetch("/api/db", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalized)
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `HTTP ${res.status}`);
    }
    return true;
  } catch (err) {
    console.error("Gagal menyimpan ke MongoDB:", err);
    await kmAlert(
      "Gagal Sinkron ke Database",
      err.message || "Pastikan MONGODB_URI sudah benar lalu Redeploy di Vercel.",
      "⚠️"
    );
    return false;
  }
}

function getSessionUserId() {
  return localStorage.getItem(SESSION_KEY) || "";
}

function setSessionUserId(userId) {
  if (userId) {
    localStorage.setItem(SESSION_KEY, userId);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

function requireAuth() {
  const uid = getSessionUserId();
  if (!uid) {
    window.location.href = "login.html";
    return "";
  }
  return uid;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatHashtags(text) {
  const safe = escapeHtml(text || "");
  return safe.replace(/(#[a-zA-Z0-9_]+)/g, '<span style="color:var(--pink-600);font-weight:700;">$1</span>');
}

function timeAgo(ts) {
  const diff = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
  if (diff < 60) return `${diff}d lalu`;
  const min = Math.floor(diff / 60);
  if (min < 60) return `${min}m lalu`;
  const jam = Math.floor(min / 60);
  if (jam < 24) return `${jam}j lalu`;
  const hari = Math.floor(jam / 24);
  return `${hari}h lalu`;
}

function kmToast(message, icon = "🐾") {
  let box = document.getElementById("kmToastBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "kmToastBox";
    box.style.cssText =
      "position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:92vw;";
    document.body.appendChild(box);
  }

  const toast = document.createElement("div");
  toast.style.cssText =
    "background:rgba(48,18,30,0.92);color:#fff;padding:9px 14px;border-radius:999px;font-size:0.82rem;font-weight:700;display:flex;align-items:center;gap:8px;box-shadow:0 8px 24px rgba(0,0,0,0.18);";
  toast.innerHTML = `<span>${escapeHtml(icon)}</span><span>${escapeHtml(message)}</span>`;
  box.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.25s ease";
    setTimeout(() => toast.remove(), 260);
  }, 2200);
}

function kmAlert(title, message, icon = "🐱") {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "km-modal-overlay";
    overlay.innerHTML = `
      <div class="km-modal">
        <div style="font-size:1.8rem;margin-bottom:6px;">${escapeHtml(icon)}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        <button class="btn-pink btn-fx" id="kmAlertOkBtn" style="width:100%;">OK</button>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#kmAlertOkBtn").onclick = () => {
      overlay.remove();
      resolve(true);
    };
  });
}

function openPhotoViewer(src, caption = "") {
  const overlay = document.createElement("div");
  overlay.className = "km-modal-overlay";
  overlay.style.background = "rgba(18, 6, 12, 0.88)";
  overlay.innerHTML = `
    <div style="max-width:94vw;max-height:90vh;display:flex;flex-direction:column;align-items:center;gap:10px;">
      <img src="${escapeHtml(src)}" alt="Preview" style="max-width:100%;max-height:76vh;border-radius:16px;object-fit:contain;background:#1b0910;" />
      ${caption ? `<div style="color:#fff;font-size:0.85rem;text-align:center;max-width:480px;">${escapeHtml(caption)}</div>` : ""}
      <button class="btn-soft btn-fx" id="closeKmViewer">Tutup</button>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector("#closeKmViewer").onclick = () => overlay.remove();
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });
}

function renderChrome(activeTab = "home", unreadCount = 0) {
  const appTitle = (typeof CONFIG !== "undefined" && CONFIG.APP_NAME) || "KucingMew";

  if (!document.getElementById("kmTopBar")) {
    const topBar = document.createElement("header");
    topBar.id = "kmTopBar";
    topBar.style.cssText =
      "position:sticky;top:0;z-index:50;background:rgba(255,250,252,0.92);backdrop-filter:blur(10px);border-bottom:1px solid var(--border);padding:10px 16px;display:flex;align-items:center;justify-content:space-between;";
    topBar.innerHTML = `
      <a href="index.html" style="text-decoration:none;color:var(--text);font-weight:800;font-size:1.05rem;display:flex;align-items:center;gap:8px;">
        <span>🐾</span>
        <span>${escapeHtml(appTitle)}</span>
      </a>
      <a href="inbox.html" style="text-decoration:none;color:var(--text);font-weight:700;font-size:0.84rem;padding:6px 11px;border-radius:999px;background:var(--pink-100);border:1px solid var(--pink-200);">
        🔔 Notif${unreadCount > 0 ? ` (${unreadCount})` : ""}
      </a>
    `;
    document.body.insertBefore(topBar, document.body.firstChild);
  } else {
    const notifLink = document.querySelector('#kmTopBar a[href="inbox.html"]');
    if (notifLink) {
      notifLink.textContent = `🔔 Notif${unreadCount > 0 ? ` (${unreadCount})` : ""}`;
    }
  }

  if (!document.getElementById("kmBottomNav")) {
    const nav = document.createElement("nav");
    nav.id = "kmBottomNav";
    nav.style.cssText =
      "position:fixed;left:0;right:0;bottom:0;z-index:50;background:rgba(255,250,252,0.95);backdrop-filter:blur(10px);border-top:1px solid var(--border);display:grid;grid-template-columns:repeat(4,1fr);padding:8px 6px;";

    const items = [
      { key: "home", label: "Home", icon: "🏠", href: "index.html" },
      { key: "global", label: "Global", icon: "🌐", href: "chat-global.html" },
      { key: "chat", label: "Chat", icon: "💬", href: "chat.html" },
      { key: "profile", label: "Profile", icon: "🐱", href: "profile.html" }
    ];

    nav.innerHTML = items
      .map((item) => {
        const active = item.key === activeTab;
        return `
          <a href="${item.href}" style="text-decoration:none;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border-radius:12px;color:${active ? "var(--pink-600)" : "var(--muted)"};font-weight:${active ? "800" : "600"};font-size:0.74rem;">
            <span style="font-size:1rem;">${item.icon}</span>
            <span>${item.label}</span>
          </a>
        `;
      })
      .join("");

    document.body.appendChild(nav);
    document.body.style.paddingBottom = "72px";
  }
}

function createRealtimeLoader(statusText = "Menghubungkan ke server...") {
  const startTime = performance.now();
  let closed = false;

  const existing = document.getElementById("kmRealtimeLoader");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "kmRealtimeLoader";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:rgba(36,12,22,0.65);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;";

  overlay.innerHTML = `
    <div style="width:100%;max-width:340px;background:#fff;border-radius:24px;padding:22px 20px;text-align:center;box-shadow:0 18px 45px rgba(0,0,0,0.22);border:1.5px solid #ffd1e0;">
      <div style="width:42px;height:42px;margin:0 auto 12px;border-radius:50%;border:3.5px solid #ffd6e5;border-top-color:#ec4899;animation:kmRtSpin 0.75s linear infinite;"></div>
      <div id="kmRtTitle" style="font-weight:800;font-size:0.98rem;color:#2b111c;margin-bottom:4px;">${escapeHtml(statusText)}</div>
      <div id="kmRtMeta" style="font-size:0.76rem;color:#8b5e70;margin-bottom:12px;">Mengukur koneksi... (0.0s)</div>
      <div style="width:100%;height:7px;background:#ffe4ee;border-radius:999px;overflow:hidden;">
        <div id="kmRtBar" style="width:18%;height:100%;background:linear-gradient(90deg,#f472b6,#db2777);border-radius:999px;transition:width 0.12s ease;"></div>
      </div>
    </div>
  `;

  if (!document.getElementById("kmRtSpinStyle")) {
    const style = document.createElement("style");
    style.id = "kmRtSpinStyle";
    style.textContent = `@keyframes kmRtSpin { to { transform: rotate(360deg); } }`;
    document.head.appendChild(style);
  }

  document.body.appendChild(overlay);

  const titleEl = overlay.querySelector("#kmRtTitle");
  const metaEl = overlay.querySelector("#kmRtMeta");
  const barEl = overlay.querySelector("#kmRtBar");

  const timer = setInterval(() => {
    if (closed) return;
    const elapsedMs = performance.now() - startTime;
    const elapsedSec = (elapsedMs / 1000).toFixed(1);
    const speedLabel =
      elapsedMs < 700
        ? "Koneksi cepat"
        : elapsedMs < 2200
          ? "Koneksi normal"
          : "Menunggu respons server...";
    if (metaEl) metaEl.textContent = `${speedLabel} • ${elapsedSec}s`;

    const ratio = 1 - Math.exp(-elapsedMs / 1400);
    const pct = Math.min(92, Math.max(18, Math.round(18 + ratio * 74)));
    if (barEl) barEl.style.width = `${pct}%`;
  }, 90);

  return {
    setText(nextText) {
      if (!closed && titleEl && nextText) {
        titleEl.textContent = nextText;
      }
    },
    async finish(targetUrl = "") {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      const totalSec = ((performance.now() - startTime) / 1000).toFixed(2);
      if (barEl) barEl.style.width = "100%";
      if (metaEl) metaEl.textContent = `Selesai dalam ${totalSec}s`;
      await new Promise((r) => setTimeout(r, 140));
      overlay.remove();
      if (targetUrl) {
        window.location.href = targetUrl;
      }
    },
    remove() {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      overlay.remove();
    }
  };
}

async function showRealtimeLoading(statusText = "Menghubungkan ke server...", targetUrl = "") {
  const loader = createRealtimeLoader(statusText);
  await new Promise((r) => setTimeout(r, 260));
  await loader.finish(targetUrl);
}
