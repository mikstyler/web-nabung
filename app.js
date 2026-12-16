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
  const res = await fetch("/api/db?t=" + Date.now(), {
    method: "GET",
    cache: "no-store"
  });
  if (!res.ok) {
    throw new Error("HTTP " + res.status);
  }
  const data = await res.json();
  const normalized = normalizeDB(data);
  localStorage.setItem(DB_LOCAL_KEY, JSON.stringify(normalized));
  return normalized;
}

async function getDB(options) {
  const opts = options || {};
  const preferCache = opts.preferCache !== false;
  const onBackgroundSync = typeof opts.onBackgroundSync === "function" ? opts.onBackgroundSync : null;

  const cached = readCachedDB();
  const hasCache = Boolean(localStorage.getItem(DB_LOCAL_KEY));

  if (preferCache && hasCache) {
    fetchServerDB()
      .then(function (fresh) {
        if (onBackgroundSync) {
          onBackgroundSync(fresh);
        }
      })
      .catch(function (err) {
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
      const errJson = await res.json().catch(function () {
        return {};
      });
      throw new Error(errJson.error || "HTTP " + res.status);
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
  return String(str == null ? "" : str)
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
  if (diff < 60) return diff + "d lalu";
  const min = Math.floor(diff / 60);
  if (min < 60) return min + "m lalu";
  const jam = Math.floor(min / 60);
  if (jam < 24) return jam + "j lalu";
  const hari = Math.floor(jam / 24);
  return hari + "h lalu";
}

document.addEventListener("pointerdown", function (e) {
  const btn = e.target && e.target.closest ? e.target.closest(".btn-fx") : null;
  if (!btn || btn.disabled) return;
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.width = size + "px";
  ripple.style.height = size + "px";
  ripple.style.left = e.clientX - rect.left - size / 2 + "px";
  ripple.style.top = e.clientY - rect.top - size / 2 + "px";
  btn.appendChild(ripple);
  setTimeout(function () {
    ripple.remove();
  }, 560);
});

function kmToast(message, icon) {
  const toastIcon = icon || "i";
  const existing = document.querySelector(".km-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = "km-toast";
  toast.innerHTML = "<span>" + escapeHtml(toastIcon) + "</span><span>" + escapeHtml(message) + "</span>";
  document.body.appendChild(toast);

  setTimeout(function () {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.2s ease";
    setTimeout(function () {
      toast.remove();
    }, 220);
  }, 2000);
}

function kmAlert(title, message, icon) {
  const alertIcon = icon || "!";
  return new Promise(function (resolve) {
    const overlay = document.createElement("div");
    overlay.className = "km-modal-overlay";
    overlay.innerHTML =
      '<div class="km-modal">' +
      '<div class="km-modal-icon">' + escapeHtml(alertIcon) + "</div>" +
      "<h3>" + escapeHtml(title) + "</h3>" +
      "<p>" + escapeHtml(message) + "</p>" +
      '<div class="km-modal-actions">' +
      '<button type="button" class="btn-pink btn-fx" id="kmAlertOkBtn">OK</button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(overlay);
    overlay.querySelector("#kmAlertOkBtn").onclick = function () {
      overlay.remove();
      resolve(true);
    };
  });
}

function openPhotoViewer(src, caption) {
  let lb = document.getElementById("kmLightbox");
  if (!lb) {
    lb = document.createElement("div");
    lb.id = "kmLightbox";
    lb.className = "km-lightbox";
    lb.innerHTML =
      '<div class="km-lightbox-bar">' +
      '<span id="kmLbCaption" style="font-size:0.84rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>' +
      '<button type="button" class="btn-soft btn-fx" id="kmLbClose">Tutup</button>' +
      "</div>" +
      '<img id="kmLbImg" alt="Preview" />';
    document.body.appendChild(lb);
    lb.querySelector("#kmLbClose").onclick = function () {
      lb.classList.remove("open");
    };
    lb.addEventListener("click", function (e) {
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

function triggerLoveBurst(anchorEl) {
  const host =
    (anchorEl && anchorEl.closest ? anchorEl.closest(".post-card") : null) ||
    document.querySelector(".post-card") ||
    document.body;

  if (!document.getElementById("kmLoveBurstStyle")) {
    const style = document.createElement("style");
    style.id = "kmLoveBurstStyle";
    style.textContent =
      ".km-love-burst-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:25;}" +
      ".km-love-particle{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(0.4);opacity:0;filter:drop-shadow(0 6px 14px rgba(224,53,108,0.28));animation:kmLoveScatter 0.85s cubic-bezier(0.22,1,0.36,1) forwards;}" +
      "@keyframes kmLoveScatter{0%{opacity:0;transform:translate(-50%,-50%) scale(0.35) rotate(0deg);}20%{opacity:1;}100%{opacity:0;transform:translate(calc(-50% + var(--tx)),calc(-50% + var(--ty))) scale(var(--sc,1.15)) rotate(var(--rot,18deg));}}";
    document.head.appendChild(style);
  }

  if (getComputedStyle(host).position === "static") {
    host.style.position = "relative";
  }

  let layer = host.querySelector(".km-love-burst-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.className = "km-love-burst-layer";
    host.appendChild(layer);
  }

  const angles = [-75, -45, -18, 12, 42, 72, -120, 118];
  angles.forEach(function (deg, idx) {
    const rad = (deg * Math.PI) / 180;
    const dist = 58 + (idx % 3) * 26;
    const tx = Math.round(Math.cos(rad) * dist) + "px";
    const ty = Math.round(Math.sin(rad) * dist - 14) + "px";
    const rot = (idx % 2 === 0 ? 1 : -1) * (14 + idx * 4) + "deg";
    const sc = (0.9 + (idx % 3) * 0.22).toFixed(2);
    const size = idx === 0 ? 34 : 22 + (idx % 2) * 5;
    const fill = idx % 2 === 0 ? "var(--pink-500)" : "var(--pink-600)";

    const el = document.createElement("div");
    el.className = "km-love-particle";
    el.style.setProperty("--tx", tx);
    el.style.setProperty("--ty", ty);
    el.style.setProperty("--rot", rot);
    el.style.setProperty("--sc", sc);
    el.innerHTML =
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' + fill + '">' +
      '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>' +
      "</svg>";
    layer.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 900);
  });
}

function renderChrome(activeTab, unreadCount) {
  const currentTab = activeTab || "home";
  const unread = Number(unreadCount || 0);
  const appTitle = (typeof CONFIG !== "undefined" && CONFIG.APP_NAME) || "KucingMew";
  const safeTitle = escapeHtml(appTitle);

  const catSvg =
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/></svg>';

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
    panel.style.overflowY = "auto";
    panel.innerHTML =
      "<div>" +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:16px;">' +
      '<div class="brand" style="gap:6px;">' +
      '<div class="brand-logo" style="width:32px;height:32px;border-radius:11px;">' + catSvg + "</div>" +
      '<span class="brand-name" style="font-size:1.05rem;">' + safeTitle + "</span>" +
      "</div>" +
      '<button type="button" class="icon-btn btn-fx" id="kmDrawerCloseBtn" aria-label="Tutup Menu" style="width:34px;height:34px;border-radius:11px;">' +
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
      "</button>" +
      "</div>" +
      '<div style="font-size:0.72rem;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:var(--muted);padding:4px 8px 6px;">Menu Utama</div>' +
      '<a href="index.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;"><span>Beranda</span></a>' +
      '<a href="inbox.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;"><span>Notifikasi</span></a>' +
      '<a href="profile.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;"><span>Profile Saya</span></a>' +
      '<a href="chat-global.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;"><span>Chat Global</span></a>' +
      '<a href="chat.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;"><span>Pesan Langsung</span></a>' +
      '<a href="rules.html" class="drawer-item" style="padding:10px 12px;margin-bottom:10px;"><span>Rules</span></a>' +
      '<div style="font-size:0.72rem;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:var(--muted);padding:4px 8px 6px;">Game Menu</div>' +
      '<button type="button" class="drawer-item btn-fx" id="kmGameMenuBtn" style="width:100%;text-align:left;background:var(--bg);padding:10px 12px;margin-bottom:10px;"><span>Game Menu</span></button>' +
      '<div style="font-size:0.72rem;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:var(--muted);padding:4px 8px 6px;">Ome TV - Pencarian Jodoh</div>' +
      '<button type="button" class="drawer-item btn-fx" id="kmOmeTvBtn" style="width:100%;text-align:left;background:var(--bg);padding:10px 12px;margin-bottom:14px;"><span>Ome TV - Pencarian Jodoh</span></button>' +
      "</div>" +
      '<div style="font-size:0.74rem;font-weight:600;color:var(--muted);text-align:center;padding-top:10px;border-top:1px solid var(--border);">@ Copyright KucingMew 2026 - 2027</div>';
    document.body.appendChild(panel);
    panel.querySelector("#kmDrawerCloseBtn").onclick = closeDrawerMenu;
    panel.querySelector("#kmGameMenuBtn").onclick = async function () {
      closeDrawerMenu();
      await kmAlert("Game Menu", "Fitur Game Menu sedang disiapkan untuk pembaruan berikutnya.", "i");
    };
    panel.querySelector("#kmOmeTvBtn").onclick = async function () {
      closeDrawerMenu();
      await kmAlert("Ome TV - Pencarian Jodoh", "Fitur Ome TV - Pencarian Jodoh segera hadir di KucingMew.", "i");
    };
  }

  let header = document.querySelector("header.topbar");
  if (!header) {
    header = document.createElement("header");
    header.className = "topbar";
    document.body.insertBefore(header, document.body.firstChild);
  }

  header.style.justifyContent = "flex-start";
  header.style.gap = "10px";
  header.innerHTML =
    '<div class="topbar-left" style="gap:6px;">' +
    '<button type="button" class="icon-btn btn-fx" id="kmMenuBtn" aria-label="Menu" style="width:36px;height:36px;">' +
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>' +
    "</button>" +
    '<a href="index.html" class="brand" style="gap:6px;">' +
    '<div class="brand-logo" style="width:32px;height:32px;">' + catSvg + "</div>" +
    '<span class="brand-name">' + safeTitle + "</span>" +
    "</a>" +
    "</div>" +
    '<div style="display:flex;align-items:center;gap:6px;margin-left:auto;">' +
    '<a href="inbox.html" class="icon-btn btn-fx" aria-label="Notifikasi" style="width:36px;height:36px;">' +
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>' +
    (unread > 0 ? '<span class="badge-dot">' + (unread > 99 ? "99+" : unread) + "</span>" : "") +
    "</a>" +
    "</div>";

  header.querySelector("#kmMenuBtn").onclick = openDrawerMenu;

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
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
    },
    {
      key: "global",
      label: "Chat Global",
      href: "chat-global.html",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
    },
    {
      key: "chat",
      label: "Chat",
      href: "chat.html",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
    },
    {
      key: "profile",
      label: "Profile",
      href: "profile.html",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>'
    }
  ];

  nav.innerHTML = navItems
    .map(function (item) {
      const activeClass = item.key === currentTab ? " active" : "";
      return (
        '<a href="' + item.href + '" class="nav-item btn-fx' + activeClass + '">' +
        item.svg +
        "<span>" + item.label + "</span>" +
        "</a>"
      );
    })
    .join("");
}

function createRealtimeLoader(statusText) {
  const text = statusText || "Menghubungkan ke server...";
  const startTime = performance.now();
  let closed = false;

  const existing = document.querySelector(".rt-loader");
  if (existing) existing.remove();

  const loader = document.createElement("div");
  loader.className = "rt-loader";
  loader.innerHTML =
    '<div class="rt-paw"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/></svg></div>' +
    '<div id="rtStatusText" style="font-weight:800;font-size:1rem;color:var(--text);">' + escapeHtml(text) + "</div>" +
    '<div class="rt-bar-wrap"><div class="rt-bar-fill" id="rtBarFill"></div></div>' +
    '<div id="rtMetaText" style="font-size:0.78rem;color:var(--muted);">Mengukur koneksi... (0.0s)</div>';
  document.body.appendChild(loader);

  const statusEl = loader.querySelector("#rtStatusText");
  const barEl = loader.querySelector("#rtBarFill");
  const metaEl = loader.querySelector("#rtMetaText");

  const timer = setInterval(function () {
    if (closed) return;
    const elapsedMs = performance.now() - startTime;
    const elapsedSec = (elapsedMs / 1000).toFixed(1);
    const speedLabel =
      elapsedMs < 700
        ? "Koneksi cepat"
        : elapsedMs < 2200
          ? "Koneksi normal"
          : "Menunggu respons server...";
    if (metaEl) metaEl.textContent = speedLabel + " • " + elapsedSec + "s";

    const ratio = 1 - Math.exp(-elapsedMs / 1300);
    const pct = Math.min(92, Math.max(18, Math.round(18 + ratio * 74)));
    if (barEl) barEl.style.width = pct + "%";
  }, 80);

  return {
    setText: function (nextText) {
      if (!closed && statusEl && nextText) {
        statusEl.textContent = nextText;
      }
    },
    finish: async function (targetUrl) {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      const totalSec = ((performance.now() - startTime) / 1000).toFixed(2);
      if (barEl) barEl.style.width = "100%";
      if (metaEl) metaEl.textContent = "Selesai dalam " + totalSec + "s";
      await new Promise(function (r) {
        setTimeout(r, 120);
      });
      loader.remove();
      if (targetUrl) {
        window.location.href = targetUrl;
      }
    },
    remove: function () {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      loader.remove();
    }
  };
}

async function showRealtimeLoading(statusText, targetUrl) {
  const loader = createRealtimeLoader(statusText);
  await new Promise(function (r) {
    setTimeout(r, 200);
  });
  await loader.finish(targetUrl);
}
