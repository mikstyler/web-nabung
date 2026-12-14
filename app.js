const DB_LOCAL_KEY = "kucingmew_db_v1";
const SESSION_KEY = "kucingmew_user_id";

const DEFAULT_DB = {
  users: [],
  posts: [
    {
      id: "post_welcome",
      userId: "system_kucingmew",
      username: "kucingmew_official",
      name: "Admin KucingMew 🐾",
      avatar: "https://api.dicebear.com/9.x/adventurer/svg?seed=MewAdmin&backgroundColor=ffd5dc",
      image: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800&q=80",
      caption: "Selamat datang di KucingMew! Bagikan momen lucumu di sini 💕 #KucingMew #Comel #Pertama",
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
      text: "Halo semuanya! Selamat mengobrol di Chat Global KucingMew 🐱✨",
      replyTo: null,
      createdAt: Date.now()
    }
  ],
  privateChats: [],
  notifications: []
};

if (window.Telegram && window.Telegram.WebApp) {
  window.Telegram.WebApp.ready();
  window.Telegram.WebApp.expand();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

document.addEventListener("click", (e) => {
  const target = e.target.closest(".btn-fx");
  if (!target) return;
  const circle = document.createElement("span");
  const diameter = Math.max(target.clientWidth, target.clientHeight);
  const radius = diameter / 2;
  const rect = target.getBoundingClientRect();
  circle.style.width = circle.style.height = `${diameter}px`;
  circle.style.left = `${e.clientX - rect.left - radius}px`;
  circle.style.top = `${e.clientY - rect.top - radius}px`;
  circle.classList.add("ripple");
  const old = target.querySelector(".ripple");
  if (old) old.remove();
  target.appendChild(circle);
});

// Buka foto lebih jelas (Lightbox)
function openPhotoViewer(src, caption = "") {
  let lb = document.getElementById("kmLightbox");
  if (!lb) {
    lb = document.createElement("div");
    lb.id = "kmLightbox";
    lb.className = "km-lightbox";
    lb.innerHTML = `
      <div class="km-lightbox-bar">
        <span id="kmLbCaption" style="font-size:0.84rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>
        <button class="btn-soft btn-fx" id="kmLbClose" style="padding:6px 12px;">✕ Tutup</button>
      </div>
      <img id="kmLbImg" src="" alt="Preview Penuh" />
    `;
    document.body.appendChild(lb);
    lb.querySelector("#kmLbClose").onclick = () => lb.classList.remove("open");
    lb.onclick = (ev) => {
      if (ev.target === lb) lb.classList.remove("open");
    };
  }
  lb.querySelector("#kmLbImg").src = src;
  lb.querySelector("#kmLbCaption").textContent = caption || "Foto KucingMew";
  lb.classList.add("open");
}

function kmAlert(title, message, icon = "🐾") {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "km-modal-overlay";
    overlay.innerHTML = `
      <div class="km-modal">
        <div class="km-modal-icon">${icon}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
        <button class="btn-pink btn-fx" id="kmOkBtn">Mengerti</button>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#kmOkBtn").onclick = () => {
      overlay.remove();
      resolve(true);
    };
  });
}

function kmConfirm(title, message, confirmText = "Ya, Lanjut", icon = "💗") {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "km-modal-overlay";
    overlay.innerHTML = `
      <div class="km-modal">
        <div class="km-modal-icon">${icon}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
        <div class="km-modal-actions">
          <button class="btn-soft btn-fx" style="flex:1" id="kmCancelBtn">Batal</button>
          <button class="btn-pink btn-fx" style="flex:1" id="kmYesBtn">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#kmCancelBtn").onclick = () => { overlay.remove(); resolve(false); };
    overlay.querySelector("#kmYesBtn").onclick = () => { overlay.remove(); resolve(true); };
  });
}

function kmToast(msg, icon = "🌸") {
  const existing = document.querySelector(".km-toast");
  if (existing) existing.remove();
  const el = document.createElement("div");
  el.className = "km-toast";
  el.innerHTML = `<span>${icon}</span><span>${escapeHtml(msg)}</span>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

async function getDB() {
  const hasRemote = CONFIG.JSONBIN_BIN_ID && CONFIG.JSONBIN_API_KEY;
  if (hasRemote) {
    try {
      const res = await fetch(`https://api.jsonbin.io/v3/b/${CONFIG.JSONBIN_BIN_ID}/latest`, {
        headers: { "X-Master-Key": CONFIG.JSONBIN_API_KEY }
      });
      if (res.ok) {
        const json = await res.json();
        const record = { ...DEFAULT_DB, ...json.record };
        localStorage.setItem(DB_LOCAL_KEY, JSON.stringify(record));
        return record;
      }
    } catch (err) {
      console.warn("Fallback ke local JSON:", err);
    }
  }
  const local = localStorage.getItem(DB_LOCAL_KEY);
  if (!local) {
    localStorage.setItem(DB_LOCAL_KEY, JSON.stringify(DEFAULT_DB));
    return structuredClone(DEFAULT_DB);
  }
  return { ...DEFAULT_DB, ...JSON.parse(local) };
}

async function saveDB(db) {
  localStorage.setItem(DB_LOCAL_KEY, JSON.stringify(db));
  const hasRemote = CONFIG.JSONBIN_BIN_ID && CONFIG.JSONBIN_API_KEY;
  if (hasRemote) {
    await fetch(`https://api.jsonbin.io/v3/b/${CONFIG.JSONBIN_BIN_ID}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Master-Key": CONFIG.JSONBIN_API_KEY
      },
      body: JSON.stringify(db)
    });
  }
}

async function showRealtimeLoading(label = "Menghubungkan ke server KucingMew...", redirectUrl = null) {
  const loader = document.createElement("div");
  loader.className = "rt-loader";
  loader.innerHTML = `
    <div class="rt-paw">
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
        <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
        <path d="M8 14v.5M16 14v.5M11.25 16.25h1.5L12 17l-.75-.75Z"/>
      </svg>
    </div>
    <h3 style="color:var(--pink-600);font-size:1.1rem;">KucingMew Sync</h3>
    <p id="rtStatus" style="font-size:0.84rem;color:var(--muted);margin-top:4px;">${escapeHtml(label)}</p>
    <div class="rt-bar-wrap"><div class="rt-bar-fill" id="rtFill"></div></div>
    <span id="rtPing" style="font-size:0.75rem;font-weight:700;color:var(--pink-600);">Mengukur ping jaringan...</span>
  `;
  document.body.appendChild(loader);

  const fill = loader.querySelector("#rtFill");
  const pingEl = loader.querySelector("#rtPing");
  const statusEl = loader.querySelector("#rtStatus");

  const start = performance.now();
  fill.style.width = "30%";

  const conn = navigator.connection || {};
  const netType = conn.effectiveType ? conn.effectiveType.toUpperCase() : "ONLINE";
  await getDB();
  const latency = Math.max(18, Math.round(performance.now() - start));

  fill.style.width = "75%";
  pingEl.textContent = `Jaringan: ${netType} • Ping: ${latency} ms`;
  statusEl.textContent = latency > 800 ? "Jaringan agak lambat, menyinkronkan data..." : "Koneksi stabil! Menyiapkan beranda...";

  const adaptiveDelay = Math.min(2200, Math.max(450, latency * 1.4));
  await new Promise((r) => setTimeout(r, adaptiveDelay));
  fill.style.width = "100%";

  await new Promise((r) => setTimeout(r, 180));
  if (redirectUrl) {
    window.location.href = redirectUrl;
  } else {
    loader.remove();
  }
}

function getCurrentUserId() {
  return localStorage.getItem(SESSION_KEY);
}

function requireAuth() {
  const uid = getCurrentUserId();
  if (!uid) {
    window.location.href = "login.html";
    return null;
  }
  return uid;
}

function formatHashtags(text) {
  const escaped = escapeHtml(text);
  return escaped.replace(/(#[a-zA-Z0-9_]+)/g, '<span class="hashtag">$1</span>');
}

function timeAgo(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "Baru saja";
  if (diff < 3600) return `${Math.floor(diff / 60)} mnt lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${Math.floor(diff / 86400)} hari lalu`;
}

// Header & Drawer dengan ikon SVG bertema pink (tanpa emoji kasar)
function renderChrome(activeTab, unreadNotifCount = 0, options = {}) {
  if (options.hideChrome) return;

  const headerHTML = `
    <header class="topbar">
      <div class="topbar-left">
        <button class="icon-btn btn-fx" id="openDrawerBtn" aria-label="Menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <circle cx="5" cy="6" r="1.5" fill="currentColor"/><line x1="10" y1="6" x2="20" y2="6"/>
            <circle cx="5" cy="12" r="1.5" fill="currentColor"/><line x1="10" y1="12" x2="20" y2="12"/>
            <circle cx="5" cy="18" r="1.5" fill="currentColor"/><line x1="10" y1="18" x2="20" y2="18"/>
          </svg>
        </button>
        <a href="index.html" class="brand">
          <div class="brand-logo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
              <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
              <path d="M8 14v.5M16 14v.5M11.25 16.25h1.5L12 17l-.75-.75Z"/>
            </svg>
          </div>
          <span class="brand-name">KucingMew</span>
        </a>
      </div>
      <a href="inbox.html" class="icon-btn btn-fx" aria-label="Kotak Masuk">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/>
          <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
        </svg>
        ${unreadNotifCount > 0 ? `<span class="badge-dot">${unreadNotifCount}</span>` : ""}
      </a>
    </header>

    <div class="drawer-backdrop" id="drawerBackdrop"></div>
    <aside class="drawer-panel" id="drawerPanel">
      <div>
        <div style="display:flex;align-items:center;gap:10px;padding-bottom:16px;border-bottom:1px solid var(--border);margin-bottom:14px;">
          <div class="brand-logo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
              <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
            </svg>
          </div>
          <div>
            <div style="font-weight:800;color:var(--pink-600);">KucingMew</div>
            <div style="font-size:0.75rem;color:var(--muted);">Komunitas Sosial Pink</div>
          </div>
        </div>

        <a href="index.html" class="drawer-item btn-fx">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5Z"/></svg>
          </span>
          <span>Beranda Publik</span>
        </a>

        <a href="profile.html" class="drawer-item btn-fx">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>
          </span>
          <span>Buat Postingan Baru</span>
        </a>

        <a href="inbox.html" class="drawer-item btn-fx">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          </span>
          <span>Kotak Masuk & Peringatan</span>
        </a>

        <a href="chat-global.html" class="drawer-item btn-fx">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>
          </span>
          <span>Chat Global</span>
        </a>

        <button class="drawer-item btn-fx" style="width:100%;background:none;text-align:left;" id="menuRulesBtn">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 21s-7-4.35-9.33-8.22C.82 9.8 2.4 5.5 6.5 5.5c2.2 0 3.7 1.2 5.5 3.1 1.8-1.9 3.3-3.1 5.5-3.1 4.1 0 5.68 4.3 3.83 7.28C19 16.65 12 21 12 21Z"/></svg>
          </span>
          <span>Aturan KucingMew</span>
        </button>
      </div>
      <button class="btn-soft btn-fx" id="drawerLogoutBtn" style="width:100%;">Keluar Akun</button>
    </aside>
  `;

  const navHTML = `
    <nav class="bottom-nav">
      <a href="index.html" class="nav-item btn-fx ${activeTab === 'home' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5Z"/></svg>
        <span>Home</span>
      </a>
      <a href="chat-global.html" class="nav-item btn-fx ${activeTab === 'global' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>
        <span>Chat Global</span>
      </a>
      <a href="chat.html" class="nav-item btn-fx ${activeTab === 'chat' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
        <span>Chat</span>
      </a>
      <a href="profile.html" class="nav-item btn-fx ${activeTab === 'profile' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>
        <span>Profile</span>
      </a>
    </nav>
  `;

  document.body.insertAdjacentHTML("afterbegin", headerHTML);
  document.body.insertAdjacentHTML("beforeend", navHTML);

  const backdrop = document.getElementById("drawerBackdrop");
  const panel = document.getElementById("drawerPanel");
  document.getElementById("openDrawerBtn").onclick = () => {
    backdrop.classList.add("open");
    panel.classList.add("open");
  };
  backdrop.onclick = () => {
    backdrop.classList.remove("open");
    panel.classList.remove("open");
  };
  document.getElementById("menuRulesBtn").onclick = () => {
    backdrop.classList.remove("open");
    panel.classList.remove("open");
    kmAlert("Aturan KucingMew", "1. Hormati sesama member.\n2. Dilarang spam atau konten berbahaya.\n3. Pelanggaran akan dikirimkan peringatan ke Kotak Masuk.", "🐾");
  };
  document.getElementById("drawerLogoutBtn").onclick = async () => {
    const ok = await kmConfirm("Keluar Akun?", "Kamu yakin ingin keluar dari KucingMew?", "Keluar", "💗");
    if (ok) {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = "login.html";
    }
  };
}
