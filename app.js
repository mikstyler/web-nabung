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
      name: "Admin KucingMew",
      avatar: "https://api.dicebear.com/9.x/adventurer/svg?seed=MewAdmin&backgroundColor=ffd5dc",
      image: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800&q=80",
      video: "",
      caption: "Selamat datang di KucingMew! Database MongoDB sudah aktif untuk semua perangkat #KucingMew",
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
      text: "Halo semuanya! Database pusat sudah aktif. Yuk daftar & mulai ngobrol",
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

function readCachedDB() {
  try {
    const cached = localStorage.getItem(DB_LOCAL_KEY);
    return cached ? normalizeDB(JSON.parse(cached)) : safeClone(DEFAULT_DB);
  } catch (_) {
    return safeClone(DEFAULT_DB);
  }
}

async function fetchServerDB() {
  const res = await fetch(`/api/db?t=${Date.now()}`, {
    method: "GET",
    cache: "no-store"
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  const normalized = normalizeDB(data);
  localStorage.setItem(DB_LOCAL_KEY, JSON.stringify(normalized));
  return normalized;
}

async function getDB(options = {}) {
  const { preferCache = true, onBackgroundSync = null } = options;
  const cached = readCachedDB();
  const hasCache = Boolean(localStorage.getItem(DB_LOCAL_KEY));

  if (preferCache && hasCache) {
    fetchServerDB()
      .then((fresh) => {
        if (typeof onBackgroundSync === "function") {
          onBackgroundSync(fresh);
        }
      })
      .catch((err) => {
        console.warn("Sinkronisasi latar belakang tertunda:", err);
      });
    return cached;
  }

  try {
    return await fetchServerDB();
  } catch (err) {
    console.error("Gagal mengambil data dari MongoDB:", err);
    return cached;
  }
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
      "!"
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
    window.location.replace("login.html");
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
  return safe.replace(/(#[a-zA-Z0-9_]+)/g, '<span class="hashtag">$1</span>');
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

// Efek ripple tombol sesuai .btn-fx di style.css
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest(".btn-fx");
  if (!btn || btn.disabled) return;
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
  ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 560);
});

function kmToast(message, icon = "i") {
  const existing = document.querySelector(".km-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = "km-toast";
  toast.innerHTML = `<span>${escapeHtml(icon)}</span><span>${escapeHtml(message)}</span>`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.2s ease";
    setTimeout(() => toast.remove(), 220);
  }, 2000);
}

function kmAlert(title, message, icon = "!") {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "km-modal-overlay";
    overlay.innerHTML = `
      <div class="km-modal">
        <div class="km-modal-icon">${escapeHtml(icon)}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        <div class="km-modal-actions">
          <button type="button" class="btn-pink btn-fx" id="kmAlertOkBtn">OK</button>
        </div>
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
  let lb = document.getElementById("kmLightbox");
  if (!lb) {
    lb = document.createElement("div");
    lb.id = "kmLightbox";
    lb.className = "km-lightbox";
    lb.innerHTML = `
      <div class="km-lightbox-bar">
        <span id="kmLbCaption" style="font-size:0.84rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>
        <button type="button" class="btn-soft btn-fx" id="kmLbClose">Tutup</button>
      </div>
      <img id="kmLbImg" alt="Preview" />
    `;
    document.body.appendChild(lb);
    lb.querySelector("#kmLbClose").onclick = () => lb.classList.remove("open");
    lb.addEventListener("click", (e) => {
      if (e.target === lb) lb.classList.remove("open");
    });
  }

  lb.querySelector("#kmLbImg").src = src || "";
  lb.querySelector("#kmLbCaption").textContent = caption || "";
  lb.classList.add("open");
}

function closeDrawerMenu() {
  const backdrop = document.getElementById("kmDrawerBackdrop");
  const panel = document.getElementById("kmDrawerPanel");
  if (backdrop) backdrop.classList.remove("open");
  if (panel) panel.classList.remove("open");
}

function openDrawerMenu() {
  const backdrop = document.getElementById("kmDrawerBackdrop");
  const panel = document.getElementById("kmDrawerPanel");
  if (backdrop) backdrop.classList.add("open");
  if (panel) panel.classList.add("open");
}

function renderChrome(activeTab = "home", unreadCount = 0) {
  const appTitle = (typeof CONFIG !== "undefined" && CONFIG.APP_NAME) || "KucingMew";

  if (!document.getElementById("kmDrawerBackdrop")) {
    const backdrop = document.createElement("div");
    backdrop.id = "kmDrawerBackdrop";
    backdrop.className = "drawer-backdrop";
    backdrop.onclick = closeDrawerMenu;
    document.body.appendChild(backdrop);
  }

  if (!document.getElementById("kmDrawerPanel")) {
    const panel = document.createElement("aside");
    panel.id = "kmDrawerPanel";
    panel.className = "drawer-panel";
    panel.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
          <div class="brand">
            <div class="brand-logo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
                <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
              </svg>
            </div>
            <span class="brand-name">${escapeHtml(appTitle)}</span>
          </div>
          <button type="button" class="icon-btn btn-fx" id="kmDrawerCloseBtn" aria-label="Tutup Menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <a href="index.html" class="drawer-item">
          <span class="drawer-ico">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          </span>
          <span>Beranda</span>
        </a>
        <a href="chat-global.html" class="drawer-item">
          <span class="drawer-ico">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          </span>
          <span>Chat Global</span>
        </a>
        <a href="chat.html" class="drawer-item">
          <span class="drawer-ico">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </span>
          <span>Pesan Langsung</span>
        </a>
        <a href="inbox.html" class="drawer-item">
          <span class="drawer-ico">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          </span>
          <span>Notifikasi</span>
        </a>
        <a href="profile.html" class="drawer-item">
          <span class="drawer-ico">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
          </span>
          <span>Profil Saya</span>
        </a>
      </div>

      <div style="font-size:0.75rem;color:var(--muted);text-align:center;">
        ${escapeHtml(appTitle)} • Terhubung MongoDB
      </div>
    `;
    document.body.appendChild(panel);
    panel.querySelector("#kmDrawerCloseBtn").onclick = closeDrawerMenu;
  }

  let header = document.querySelector("header.topbar");
  if (!header) {
    header = document.createElement("header");
    header.className = "topbar";
    document.body.insertBefore(header, document.body.firstChild);
  }

  header.innerHTML = `
    <div class="topbar-left">
      <button type="button" class="icon-btn btn-fx" id="kmMenuBtn" aria-label="Menu">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>
        </svg>
      </button>
      <a href="index.html" class="brand">
        <div class="brand-logo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
            <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
          </svg>
        </div>
        <span class="brand-name">${escapeHtml(appTitle)}</span>
      </a>
    </div>

    <div style="display:flex;align-items:center;gap:8px;">
      <a href="inbox.html" class="icon-btn btn-fx" aria-label="Notifikasi">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
        </svg>
        ${unreadCount > 0 ? `<span class="badge-dot">${unreadCount > 99 ? "99+" : unreadCount}</span>` : ""}
      </a>
      <button type="button" class="icon-btn btn-fx" id="kmMoreBtn" aria-label="Opsi Lainnya">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/>
        </svg>
      </button>
    </div>
  `;

  header.querySelector("#kmMenuBtn").onclick = openDrawerMenu;
  header.querySelector("#kmMoreBtn").onclick = async () => {
    await kmAlert(
      appTitle,
      "Gunakan menu navigasi di bawah untuk berpindah ke Home, Chat Global, Chat, atau Profile.",
      "i"
    );
  };

  let nav = document.querySelector("nav.bottom-nav");
  if (!nav) {
    nav = document.createElement("nav");
    nav.className = "bottom-nav";
    document.body.appendChild(nav);
  }

  const navItems = [
    {
      key: "home",
      label: "Home",
      href: "index.html",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
    },
    {
      key: "global",
      label: "Chat Global",
      href: "chat-global.html",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`
    },
    {
      key: "chat",
      label: "Chat",
      href: "chat.html",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`
    },
    {
      key: "profile",
      label: "Profile",
      href: "profile.html",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>`
    }
  ];

  nav.innerHTML = navItems
    .map(
      (item) => `
      <a href="${item.href}" class="nav-item btn-fx ${item.key === activeTab ? "active" : ""}">
        ${item.svg}
        <span>${item.label}</span>
      </a>
    `
    )
    .join("");
}

function createRealtimeLoader(statusText = "Menghubungkan ke server...") {
  const startTime = performance.now();
  let closed = false;

  const existing = document.querySelector(".rt-loader");
  if (existing) existing.remove();

  const loader = document.createElement("div");
  loader.className = "rt-loader";
  loader.innerHTML = `
    <div class="rt-paw">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
        <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
      </svg>
    </div>
    <div id="rtStatusText" style="font-weight:800;font-size:1rem;color:var(--text);">${escapeHtml(statusText)}</div>
    <div class="rt-bar-wrap">
      <div class="rt-bar-fill" id="rtBarFill"></div>
    </div>
    <div id="rtMetaText" style="font-size:0.78rem;color:var(--muted);">Mengukur koneksi... (0.0s)</div>
  `;
  document.body.appendChild(loader);

  const statusEl = loader.querySelector("#rtStatusText");
  const barEl = loader.querySelector("#rtBarFill");
  const metaEl = loader.querySelector("#rtMetaText");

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

    const ratio = 1 - Math.exp(-elapsedMs / 1300);
    const pct = Math.min(92, Math.max(18, Math.round(18 + ratio * 74)));
    if (barEl) barEl.style.width = `${pct}%`;
  }, 80);

  return {
    setText(nextText) {
      if (!closed && statusEl && nextText) {
        statusEl.textContent = nextText;
      }
    },
    async finish(targetUrl = "") {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      const totalSec = ((performance.now() - startTime) / 1000).toFixed(2);
      if (barEl) barEl.style.width = "100%";
      if (metaEl) metaEl.textContent = `Selesai dalam ${totalSec}s`;
      await new Promise((r) => setTimeout(r, 120));
      loader.remove();
      if (targetUrl) {
        window.location.href = targetUrl;
      }
    },
    remove() {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      loader.remove();
    }
  };
}

async function showRealtimeLoading(statusText = "Menghubungkan ke server...", targetUrl = "") {
  const loader = createRealtimeLoader(statusText);
  await new Promise((r) => setTimeout(r, 200));
  await loader.finish(targetUrl);
}
