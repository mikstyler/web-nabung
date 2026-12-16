function triggerLoveBurst(anchorEl) {
  const host =
    (anchorEl && anchorEl.closest(".post-card")) ||
    document.querySelector(".post-card") ||
    document.body;

  if (!document.getElementById("kmLoveBurstStyle")) {
    const style = document.createElement("style");
    style.id = "kmLoveBurstStyle";
    style.textContent = `
      .km-love-burst-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
        z-index: 25;
      }
      .km-love-particle {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%) scale(0.4);
        opacity: 0;
        filter: drop-shadow(0 6px 14px rgba(224, 53, 108, 0.28));
        animation: kmLoveScatter 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes kmLoveScatter {
        0% {
          opacity: 0;
          transform: translate(-50%, -50%) scale(0.35) rotate(0deg);
        }
        20% {
          opacity: 1;
        }
        100% {
          opacity: 0;
          transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(var(--sc, 1.15)) rotate(var(--rot, 18deg));
        }
      }
    `;
    document.head.appendChild(style);
  }

  const computedPos = getComputedStyle(host).position;
  if (computedPos === "static") {
    host.style.position = "relative";
  }

  let layer = host.querySelector(".km-love-burst-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.className = "km-love-burst-layer";
    host.appendChild(layer);
  }

  const angles = [-75, -45, -18, 12, 42, 72, -120, 118];
  angles.forEach((deg, idx) => {
    const rad = (deg * Math.PI) / 180;
    const dist = 58 + (idx % 3) * 26;
    const tx = `${Math.round(Math.cos(rad) * dist)}px`;
    const ty = `${Math.round(Math.sin(rad) * dist - 14)}px`;
    const rot = `${(idx % 2 === 0 ? 1 : -1) * (14 + idx * 4)}deg`;
    const sc = (0.9 + (idx % 3) * 0.22).toFixed(2);
    const size = idx === 0 ? 34 : 22 + (idx % 2) * 5;

    const el = document.createElement("div");
    el.className = "km-love-particle";
    el.style.setProperty("--tx", tx);
    el.style.setProperty("--ty", ty);
    el.style.setProperty("--rot", rot);
    el.style.setProperty("--sc", sc);
    el.innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${idx % 2 === 0 ? "var(--pink-500)" : "var(--pink-600)"}">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
      </svg>
    `;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 900);
  });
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
    panel.style.overflowY = "auto";
    panel.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:16px;">
          <div class="brand" style="gap:6px;">
            <div class="brand-logo" style="width:32px;height:32px;border-radius:11px;">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
                <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
              </svg>
            </div>
            <span class="brand-name" style="font-size:1.05rem;">${escapeHtml(appTitle)}</span>
          </div>
          <button type="button" class="icon-btn btn-fx" id="kmDrawerCloseBtn" aria-label="Tutup Menu" style="width:34px;height:34px;border-radius:11px;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div style="font-size:0.72rem;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:var(--muted);padding:4px 8px 6px;">
          Menu Utama
        </div>
        <a href="index.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          </span>
          <span>Beranda</span>
        </a>
        <a href="inbox.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          </span>
          <span>Notifikasi</span>
        </a>
        <a href="profile.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
          </span>
          <span>Profile Saya</span>
        </a>
        <a href="chat-global.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          </span>
          <span>Chat Global</span>
        </a>
        <a href="chat.html" class="drawer-item" style="padding:10px 12px;margin-bottom:4px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </span>
          <span>Pesan Langsung</span>
        </a>
        <a href="rules.html" class="drawer-item" style="padding:10px 12px;margin-bottom:10px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </span>
          <span>Rules</span>
        </a>

        <div style="font-size:0.72rem;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:var(--muted);padding:4px 8px 6px;">
          Game Menu
        </div>
        <button type="button" class="drawer-item btn-fx" id="kmGameMenuBtn" style="width:100%;text-align:left;background:var(--bg);padding:10px 12px;margin-bottom:10px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="6" width="20" height="12" rx="3"/><path d="M8 12h4M10 10v4"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/></svg>
          </span>
          <span>Game Menu</span>
        </button>

        <div style="font-size:0.72rem;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:var(--muted);padding:4px 8px 6px;">
          Ome TV - Pencarian Jodoh
        </div>
        <button type="button" class="drawer-item btn-fx" id="kmOmeTvBtn" style="width:100%;text-align:left;background:var(--bg);padding:10px 12px;margin-bottom:14px;">
          <span class="drawer-ico">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </span>
          <span>Ome TV - Pencarian Jodoh</span>
        </button>
      </div>

      <div style="font-size:0.74rem;font-weight:600;color:var(--muted);text-align:center;padding-top:10px;border-top:1px solid var(--border);">
        @ Copyright KucingMew 2026 - 2027
      </div>
    `;
    document.body.appendChild(panel);
    panel.querySelector("#kmDrawerCloseBtn").onclick = closeDrawerMenu;
    panel.querySelector("#kmGameMenuBtn").onclick = async () => {
      closeDrawerMenu();
      await kmAlert("Game Menu", "Fitur Game Menu sedang disiapkan untuk pembaruan berikutnya.", "i");
    };
    panel.querySelector("#kmOmeTvBtn").onclick = async () => {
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

  header.innerHTML = `
    <div class="topbar-left" style="gap:6px;">
      <button type="button" class="icon-btn btn-fx" id="kmMenuBtn" aria-label="Menu" style="width:36px;height:36px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>
        </svg>
      </button>
      <a href="index.html" class="brand" style="gap:6px;">
        <div class="brand-logo" style="width:32px;height:32px;">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">
            <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/>
          </svg>
        </div>
        <span class="brand-name">${escapeHtml(appTitle)}</span>
      </a>
    </div>

    <div style="display:flex;align-items:center;gap:6px;margin-left:auto;">
      <a href="inbox.html" class="icon-btn btn-fx" aria-label="Notifikasi" style="width:36px;height:36px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
        </svg>
        ${unreadCount > 0 ? `<span class="badge-dot">${unreadCount > 99 ? "99+" : unreadCount}</span>` : ""}
      </a>
    </div>
  `;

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
