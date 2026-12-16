const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;
let cachedClient = null;
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  if (!uri) {
    throw new Error("MONGODB_URI belum diset di Environment Variables Vercel.");
  }

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db("kucingmew_db");

  cachedClient = client;
  cachedDb = db;
  return db;
}

const DEFAULT_STATE = {
  _id: "main_state",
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

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, PUT, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const db = await connectToDatabase();
    const col = db.collection("app_data");

    if (req.method === "GET") {
      let doc = await col.findOne({ _id: "main_state" });
      if (!doc) {
        await col.insertOne(DEFAULT_STATE);
        doc = DEFAULT_STATE;
      }
      const { _id, ...cleanData } = doc;
      return res.status(200).json(cleanData);
    }

    if (req.method === "PUT" || req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const nextState = {
        users: Array.isArray(body?.users) ? body.users : [],
        posts: Array.isArray(body?.posts) ? body.posts : [],
        globalChats: Array.isArray(body?.globalChats) ? body.globalChats : [],
        privateChats: Array.isArray(body?.privateChats) ? body.privateChats : [],
        notifications: Array.isArray(body?.notifications) ? body.notifications : []
      };

      await col.updateOne(
        { _id: "main_state" },
        { $set: nextState },
        { upsert: true }
      );
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Method tidak diizinkan" });
  } catch (err) {
    console.error("MongoDB API Error:", err);
    return res.status(500).json({ error: err.message });
  }
};
