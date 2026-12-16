const DB_LOCAL_KEY = "kucingmew_mongo_cache_v1";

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

function normalizeDB(raw) {
  const base = structuredClone(DEFAULT_DB);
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
  return cached ? normalizeDB(JSON.parse(cached)) : structuredClone(DEFAULT_DB);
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
    if (typeof kmAlert === "function") {
      await kmAlert(
        "Gagal Sinkron ke Database",
        err.message || "Pastikan MONGODB_URI sudah benar lalu Redeploy di Vercel.",
        "⚠️"
      );
    }
    return false;
  }
}
