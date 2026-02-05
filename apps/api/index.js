const express = require("express");
const http = require("http");              // ✅ REQUIRED
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");
const { Server } = require("socket.io");   // ✅ REQUIRED

const app = express();
const server = http.createServer(app);

/* ✅ DEFINE io IMMEDIATELY */
const io = new Server(server, {
  cors: { origin: "*" },
});

app.use(cors());
app.use(express.json({ limit: "10mb" }));



/* ---------- DATABASE ---------- */
const pool = new Pool({
  host: "postgres",
  user: "app",
  password: "app",
  database: "app",
  port: 5432,
});

/* ---------- DB INIT ---------- */
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS phone TEXT,
    ADD COLUMN IF NOT EXISTS course TEXT,
    ADD COLUMN IF NOT EXISTS year INTEGER,
    ADD COLUMN IF NOT EXISTS dob DATE,
    ADD COLUMN IF NOT EXISTS department TEXT,
    ADD COLUMN IF NOT EXISTS roll_no TEXT,
    ADD COLUMN IF NOT EXISTS gender TEXT,
    ADD COLUMN IF NOT EXISTS address TEXT,
    ADD COLUMN IF NOT EXISTS city TEXT,
    ADD COLUMN IF NOT EXISTS state TEXT,
    ADD COLUMN IF NOT EXISTS country TEXT,
    ADD COLUMN IF NOT EXISTS bio TEXT;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_images (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS likes (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (post_id, user_id)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id SERIAL PRIMARY KEY,
      user1_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user2_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (user1_id, user2_id)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (user_id)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS lost_found (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      location TEXT,
      status TEXT NOT NULL,
      is_anonymous BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS complaints (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      is_anonymous BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS market_items (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      price NUMERIC(12,2) NOT NULL,
      image_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS market_item_images (
      id SERIAL PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES market_items(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS rooms (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS room_members (
      id SERIAL PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (room_id, user_id)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS room_messages (
      id SERIAL PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE messages
    ADD COLUMN IF NOT EXISTS receiver_id INTEGER;
  `);

  await pool.query(`
    ALTER TABLE messages
    ADD COLUMN IF NOT EXISTS sender_id INTEGER;
  `);

  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE constraint_type = 'FOREIGN KEY'
          AND table_name = 'messages'
          AND constraint_name = 'messages_receiver_id_fkey'
      ) THEN
        ALTER TABLE messages
        ADD CONSTRAINT messages_receiver_id_fkey
        FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE;
      END IF;
    END
    $$;
  `);

  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE constraint_type = 'FOREIGN KEY'
          AND table_name = 'messages'
          AND constraint_name = 'messages_sender_id_fkey'
      ) THEN
        ALTER TABLE messages
        ADD CONSTRAINT messages_sender_id_fkey
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE;
      END IF;
    END
    $$;
  `);

  await pool.query(`
    INSERT INTO conversations (user1_id, user2_id)
    SELECT
      LEAST(sender_id::int, receiver_id::int) AS user1_id,
      GREATEST(sender_id::int, receiver_id::int) AS user2_id
    FROM messages
    WHERE sender_id IS NOT NULL AND receiver_id IS NOT NULL
    GROUP BY 1, 2
    ON CONFLICT (user1_id, user2_id) DO NOTHING;
  `);
}

async function initDbWithRetry() {
  const maxAttempts = 5;
  const delayMs = 2000;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await initDb();
      return;
    } catch (err) {
      console.error(
        `DB INIT ERROR (attempt ${attempt}/${maxAttempts}):`,
        err
      );
      if (attempt === maxAttempts) {
        process.exit(1);
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

initDbWithRetry();

/* ---------- CONSTANTS ---------- */
const JWT_SECRET = "dev_secret";

/* ---------- AUTH MIDDLEWARE ---------- */
function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "No token" });

  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

async function adminMiddleware(req, res, next) {
  try {
    const result = await pool.query(
      "SELECT 1 FROM admins WHERE user_id = $1",
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(403).json({ message: "Admin only" });
    }
    next();
  } catch (err) {
    console.error("ADMIN AUTH ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
}

/* ---------- HEALTH CHECK ---------- */
app.get("/", (_, res) => res.send("API is running"));

const bcrypt = require("bcryptjs");

function normalizeImageUrl(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("data:")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, "https://");
  }
  return `https://${trimmed}`;
}

async function isAdminUser(userId) {
  const result = await pool.query(
    "SELECT 1 FROM admins WHERE user_id = $1",
    [userId]
  );
  return result.rows.length > 0;
}

/* ---------- AUTH: ME ---------- */
app.get("/me", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        id,
        name,
        email,
        phone,
        course,
        year,
        dob,
        department,
        roll_no,
        gender,
        address,
        city,
        state,
        country,
        bio,
        EXISTS (
          SELECT 1 FROM admins WHERE user_id = users.id
        ) AS is_admin
      FROM users
      WHERE id = $1
      `,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("ME ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- AUTH: UPDATE PROFILE ---------- */
app.put("/me", authMiddleware, async (req, res) => {
  try {
    const fields = [];
    const values = [];
    let idx = 1;

    function addField(key, value) {
      fields.push(`${key} = $${idx}`);
      values.push(value);
      idx += 1;
    }

    if (typeof req.body.name === "string") {
      addField("name", req.body.name.trim());
    }
    if (typeof req.body.phone === "string") {
      addField("phone", req.body.phone.trim());
    }
    if (typeof req.body.course === "string") {
      addField("course", req.body.course.trim());
    }
    if (typeof req.body.department === "string") {
      addField("department", req.body.department.trim());
    }
    if (typeof req.body.roll_no === "string") {
      addField("roll_no", req.body.roll_no.trim());
    }
    if (typeof req.body.gender === "string") {
      addField("gender", req.body.gender.trim());
    }
    if (typeof req.body.address === "string") {
      addField("address", req.body.address.trim());
    }
    if (typeof req.body.city === "string") {
      addField("city", req.body.city.trim());
    }
    if (typeof req.body.state === "string") {
      addField("state", req.body.state.trim());
    }
    if (typeof req.body.country === "string") {
      addField("country", req.body.country.trim());
    }
    if (typeof req.body.bio === "string") {
      addField("bio", req.body.bio.trim());
    }
    if (typeof req.body.year !== "undefined") {
      const year = Number(req.body.year);
      if (Number.isFinite(year)) {
        addField("year", year);
      }
    }
    if (typeof req.body.dob === "string" && req.body.dob) {
      addField("dob", req.body.dob);
    }
    if (typeof req.body.password === "string" && req.body.password) {
      const hashed = await bcrypt.hash(req.body.password, 10);
      addField("password", hashed);
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: "No changes" });
    }

    values.push(req.user.id);
    await pool.query(
      `UPDATE users SET ${fields.join(", ")} WHERE id = $${idx}`,
      values
    );

    res.json({ ok: true });
  } catch (err) {
    console.error("UPDATE PROFILE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- AUTH: REGISTER ---------- */
app.post("/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1,$2,$3)",
      [name, email, hashed]
    );

    res.json({ message: "User created" });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- AUTH: LOGIN ---------- */
app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password);

    if (!ok) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- USERS: SEARCH ---------- */
app.get("/users", authMiddleware, async (req, res) => {
  try {
    const q = (req.query.search || "").toString().trim();
    const like = `%${q}%`;

    const result = await pool.query(
      `
      SELECT id, name, email
      FROM users
      WHERE id <> $1
        AND ($2 = '' OR name ILIKE $3)
      ORDER BY name ASC
      LIMIT 50
      `,
      [req.user.id, q, like]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("USERS SEARCH ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- USERS: GET BY ID ---------- */
app.get("/users/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const result = await pool.query(
      `
      SELECT
        id,
        name,
        email,
        phone,
        course,
        year,
        dob,
        department,
        roll_no,
        gender,
        address,
        city,
        state,
        country,
        bio
      FROM users
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("USER GET ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- ROOMS: LIST ---------- */
app.get("/rooms", authMiddleware, async (req, res) => {
  try {
    const me = req.user.id;
    const result = await pool.query(
      `
      SELECT
        r.id,
        r.name,
        r.created_at,
        r.created_by,
        EXISTS (
          SELECT 1 FROM admins a WHERE a.user_id = r.created_by
        ) AS created_by_admin
      FROM rooms r
      JOIN room_members rm ON rm.room_id = r.id
      WHERE rm.user_id = $1
      ORDER BY r.created_at DESC
      `,
      [me]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("ROOMS LIST ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- ROOMS: CREATE ---------- */
app.post("/rooms", authMiddleware, async (req, res) => {
  try {
    const { name, memberIds } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Room name required" });
    }

    const me = req.user.id;
    const members = Array.isArray(memberIds) ? memberIds : [];
    const uniqueMembers = Array.from(
      new Set([me, ...members.map((id) => Number(id))])
    ).filter((id) => Number.isFinite(id));

    const result = await pool.query(
      "INSERT INTO rooms (name, created_by) VALUES ($1, $2) RETURNING id",
      [name.trim(), me]
    );

    const roomId = result.rows[0].id;

    await Promise.all(
      uniqueMembers.map((id) =>
        pool.query(
          `
          INSERT INTO room_members (room_id, user_id)
          VALUES ($1, $2)
          ON CONFLICT (room_id, user_id) DO NOTHING
          `,
          [roomId, id]
        )
      )
    );

    res.json({ id: roomId });
  } catch (err) {
    console.error("ROOM CREATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- ROOMS: ADD MEMBERS ---------- */
app.post("/rooms/:roomId/members", authMiddleware, async (req, res) => {
  try {
    const roomId = Number(req.params.roomId);
    const { memberIds } = req.body;
    if (!Number.isFinite(roomId)) {
      return res.status(400).json({ message: "Invalid room id" });
    }

    const me = req.user.id;
    const isMember = await pool.query(
      "SELECT 1 FROM room_members WHERE room_id = $1 AND user_id = $2",
      [roomId, me]
    );
    if (isMember.rows.length === 0) {
      return res.status(403).json({ message: "Not a room member" });
    }

    const members = Array.isArray(memberIds) ? memberIds : [];
    const uniqueMembers = Array.from(
      new Set(members.map((id) => Number(id)))
    ).filter((id) => Number.isFinite(id));

    await Promise.all(
      uniqueMembers.map((id) =>
        pool.query(
          `
          INSERT INTO room_members (room_id, user_id)
          VALUES ($1, $2)
          ON CONFLICT (room_id, user_id) DO NOTHING
          `,
          [roomId, id]
        )
      )
    );

    res.json({ ok: true });
  } catch (err) {
    console.error("ROOM ADD MEMBERS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- ROOMS: MESSAGES ---------- */
app.get("/rooms/:roomId/messages", authMiddleware, async (req, res) => {
  try {
    const roomId = Number(req.params.roomId);
    const me = req.user.id;
    if (!Number.isFinite(roomId)) {
      return res.status(400).json({ message: "Invalid room id" });
    }

    const isMember = await pool.query(
      "SELECT 1 FROM room_members WHERE room_id = $1 AND user_id = $2",
      [roomId, me]
    );
    if (isMember.rows.length === 0) {
      return res.status(403).json({ message: "Not a room member" });
    }

    const result = await pool.query(
      `
      SELECT rm.sender_id, rm.content, rm.created_at
      FROM room_messages rm
      WHERE rm.room_id = $1
      ORDER BY rm.created_at ASC
      `,
      [roomId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("ROOM MESSAGES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- CHAT: CONVERSATIONS ---------- */
app.get("/conversations", authMiddleware, async (req, res) => {
  try {
    const me = req.user.id;

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.name,
        m.content AS last_message,
        m.created_at AS last_at
      FROM conversations c
      JOIN users u
        ON u.id = CASE
          WHEN c.user1_id = $1 THEN c.user2_id
          ELSE c.user1_id
        END
      LEFT JOIN LATERAL (
        SELECT content, created_at
        FROM messages
        WHERE (sender_id = $1 AND receiver_id = u.id)
           OR (sender_id = u.id AND receiver_id = $1)
        ORDER BY created_at DESC
        LIMIT 1
      ) m ON true
      WHERE c.user1_id = $1 OR c.user2_id = $1
      ORDER BY m.created_at DESC NULLS LAST
      `,
      [me]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("CONVERSATIONS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MARKET: LIST ---------- */
app.get("/market/items", authMiddleware, async (req, res) => {
  try {
    const search = (req.query.search || "").toString().trim();
    const sort = (req.query.sort || "recent").toString();
    const time = (req.query.time || "all").toString();
    const start = (req.query.start || "").toString();
    const end = (req.query.end || "").toString();
    const like = `%${search}%`;

    const sortSql =
      sort === "price_asc"
        ? "i.price ASC"
        : sort === "price_desc"
        ? "i.price DESC"
        : sort === "name_asc"
        ? "i.name ASC"
        : "i.created_at DESC";

    const where = [];
    const params = [search, like];
    let idx = 3;

    if (time === "24h") {
      where.push(`i.created_at >= NOW() - INTERVAL '24 hours'`);
    } else if (time === "7d") {
      where.push(`i.created_at >= NOW() - INTERVAL '7 days'`);
    } else if (time === "30d") {
      where.push(`i.created_at >= NOW() - INTERVAL '30 days'`);
    }
    if (start) {
      where.push(`i.created_at >= $${idx}`);
      params.push(start);
      idx += 1;
    }
    if (end) {
      where.push(`i.created_at <= $${idx}`);
      params.push(end);
      idx += 1;
    }

    const whereSql = where.length ? `AND ${where.join(" AND ")}` : "";

    const result = await pool.query(
      `
      SELECT
        i.id,
        i.name,
        i.description,
        i.price,
        i.image_url,
        i.created_at,
        u.id AS seller_id,
        u.name AS seller_name,
        COALESCE(
          ARRAY_AGG(mi.image_url ORDER BY mi.created_at ASC)
          FILTER (WHERE mi.image_url IS NOT NULL),
          ARRAY[]::text[]
        ) AS images
      FROM market_items i
      JOIN users u ON u.id = i.user_id
      LEFT JOIN market_item_images mi ON mi.item_id = i.id
      WHERE ($1 = '' OR i.name ILIKE $2 OR i.description ILIKE $2)
      ${whereSql}
      GROUP BY i.id, u.id
      ORDER BY ${sortSql}
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    console.error("MARKET LIST ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MARKET: MY ITEMS ---------- */
app.get("/market/my-items", authMiddleware, async (req, res) => {
  try {
    const sort = (req.query.sort || "recent").toString();
    const time = (req.query.time || "all").toString();
    const start = (req.query.start || "").toString();
    const end = (req.query.end || "").toString();

    const sortSql = sort === "oldest" ? "i.created_at ASC" : "i.created_at DESC";
    const where = [];
    const params = [req.user.id];
    let idx = 2;

    if (time === "24h") {
      where.push(`i.created_at >= NOW() - INTERVAL '24 hours'`);
    } else if (time === "7d") {
      where.push(`i.created_at >= NOW() - INTERVAL '7 days'`);
    } else if (time === "30d") {
      where.push(`i.created_at >= NOW() - INTERVAL '30 days'`);
    }
    if (start) {
      where.push(`i.created_at >= $${idx}`);
      params.push(start);
      idx += 1;
    }
    if (end) {
      where.push(`i.created_at <= $${idx}`);
      params.push(end);
      idx += 1;
    }

    const whereSql = where.length ? `AND ${where.join(" AND ")}` : "";

    const result = await pool.query(
      `
      SELECT
        i.id,
        i.name,
        i.description,
        i.price,
        i.image_url,
        i.created_at,
        COALESCE(
          ARRAY_AGG(mi.image_url ORDER BY mi.created_at ASC)
          FILTER (WHERE mi.image_url IS NOT NULL),
          ARRAY[]::text[]
        ) AS images
      FROM market_items i
      LEFT JOIN market_item_images mi ON mi.item_id = i.id
      WHERE i.user_id = $1
      ${whereSql}
      GROUP BY i.id
      ORDER BY ${sortSql}
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    console.error("MARKET MY ITEMS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MARKET: CREATE ---------- */
app.post("/market/items", authMiddleware, async (req, res) => {
  try {
    const { name, description } = req.body;
    const rawPrice = req.body.price ?? req.body.cost;
    const rawImage = req.body.imageUrl ?? req.body.pic ?? req.body.image;
    const images = Array.isArray(req.body.images)
      ? req.body.images
      : [];
    const parsedPrice = Number(rawPrice);
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name required" });
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ message: "Valid price required" });
    }

    const primaryImage =
      images.length > 0
        ? normalizeImageUrl(String(images[0]))
        : rawImage
        ? normalizeImageUrl(String(rawImage))
        : null;

    const result = await pool.query(
      `
      INSERT INTO market_items (user_id, name, description, price, image_url)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
      `,
      [
        req.user.id,
        name.trim(),
        description ? description.trim() : null,
        parsedPrice,
        primaryImage,
      ]
    );

    const itemId = result.rows[0].id;

    const imageValues = images
      .map((img) => normalizeImageUrl(String(img)))
      .filter((img) => img && img.length > 0);

    if (imageValues.length > 0) {
      await Promise.all(
        imageValues.map((url) =>
          pool.query(
            `
            INSERT INTO market_item_images (item_id, image_url)
            VALUES ($1, $2)
            `,
            [itemId, url]
          )
        )
      );
    } else if (primaryImage) {
      await pool.query(
        `
        INSERT INTO market_item_images (item_id, image_url)
        VALUES ($1, $2)
        `,
        [itemId, primaryImage]
      );
    }

    res.json({ id: itemId });
  } catch (err) {
    console.error("MARKET CREATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MARKET: UPDATE ---------- */
app.put("/market/items/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const owner = await pool.query(
      "SELECT id FROM market_items WHERE id = $1 AND user_id = $2",
      [id, req.user.id]
    );
    if (owner.rows.length === 0) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const { name, description } = req.body;
    const rawPrice = req.body.price ?? req.body.cost;
    const images = Array.isArray(req.body.images)
      ? req.body.images
      : [];

    const updates = [];
    const values = [];
    let idx = 1;

    function addField(key, value) {
      updates.push(`${key} = $${idx}`);
      values.push(value);
      idx += 1;
    }

    if (typeof name === "string" && name.trim()) {
      addField("name", name.trim());
    }
    if (typeof description === "string") {
      addField("description", description.trim());
    }
    if (typeof rawPrice !== "undefined") {
      const parsed = Number(rawPrice);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return res.status(400).json({ message: "Valid price required" });
      }
      addField("price", parsed);
    }

    if (images.length > 0) {
      addField("image_url", normalizeImageUrl(String(images[0])));
    }

    if (updates.length > 0) {
      values.push(id);
      await pool.query(
        `UPDATE market_items SET ${updates.join(", ")} WHERE id = $${idx}`,
        values
      );
    }

    if (images.length > 0) {
      await pool.query(
        "DELETE FROM market_item_images WHERE item_id = $1",
        [id]
      );
      await Promise.all(
        images
          .map((img) => normalizeImageUrl(String(img)))
          .filter((img) => img && img.length > 0)
          .map((url) =>
            pool.query(
              `
              INSERT INTO market_item_images (item_id, image_url)
              VALUES ($1, $2)
              `,
              [id, url]
            )
          )
      );
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("MARKET UPDATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MARKET: DELETE ---------- */
app.delete("/market/items/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const result = await pool.query(
      "DELETE FROM market_items WHERE id = $1 AND user_id = $2",
      [id, req.user.id]
    );

    res.json({ deleted: result.rowCount > 0 });
  } catch (err) {
    console.error("MARKET DELETE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MARKET: GET ---------- */
app.get("/market/items/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const result = await pool.query(
      `
      SELECT
        i.id,
        i.name,
        i.description,
        i.price,
        i.image_url,
        i.created_at,
        u.id AS seller_id,
        u.name AS seller_name,
        COALESCE(
          ARRAY_AGG(mi.image_url ORDER BY mi.created_at ASC)
          FILTER (WHERE mi.image_url IS NOT NULL),
          ARRAY[]::text[]
        ) AS images
      FROM market_items i
      JOIN users u ON u.id = i.user_id
      LEFT JOIN market_item_images mi ON mi.item_id = i.id
      WHERE i.id = $1
      GROUP BY i.id, u.id
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("MARKET GET ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- ADMIN: USERS ---------- */
app.get("/admin/users", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        u.phone,
        u.course,
        u.year,
        u.dob,
        u.department,
        u.roll_no,
        u.gender,
        u.city,
        u.state,
        u.country,
        u.created_at,
        EXISTS (SELECT 1 FROM admins a WHERE a.user_id = u.id) AS is_admin
      FROM users u
      ORDER BY u.id ASC
      `
    );

    res.json(result.rows);
  } catch (err) {
    console.error("ADMIN USERS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- ADMIN: ADD/REMOVE ADMIN ---------- */
app.post(
  "/admin/users/:id/make-admin",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      await pool.query(
        `
        INSERT INTO admins (user_id, created_by)
        VALUES ($1, $2)
        ON CONFLICT (user_id) DO NOTHING
        `,
        [id, req.user.id]
      );

      res.json({ ok: true });
    } catch (err) {
      console.error("ADMIN ADD ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

app.delete(
  "/admin/users/:id/remove-admin",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      await pool.query("DELETE FROM admins WHERE user_id = $1", [id]);
      res.json({ ok: true });
    } catch (err) {
      console.error("ADMIN REMOVE ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- ADMIN: RESET USER PASSWORD ---------- */
app.post(
  "/admin/users/:id/reset-password",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { newPassword } = req.body;
      if (!Number.isFinite(id) || !newPassword) {
        return res.status(400).json({ message: "Invalid request" });
      }

      const hashed = await bcrypt.hash(String(newPassword), 10);
      await pool.query("UPDATE users SET password = $1 WHERE id = $2", [
        hashed,
        id,
      ]);

      res.json({ ok: true });
    } catch (err) {
      console.error("ADMIN RESET PASSWORD ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- ADMIN: DELETE USER ---------- */
app.delete(
  "/admin/users/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      const result = await pool.query("DELETE FROM users WHERE id = $1", [
        id,
      ]);
      res.json({ deleted: result.rowCount > 0 });
    } catch (err) {
      console.error("ADMIN DELETE USER ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- ADMIN: DELETE POST ---------- */
app.delete(
  "/admin/posts/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid post id" });
      }

      const result = await pool.query("DELETE FROM posts WHERE id = $1", [
        id,
      ]);
      res.json({ deleted: result.rowCount > 0 });
    } catch (err) {
      console.error("ADMIN DELETE POST ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- ADMIN: DELETE COMMENT ---------- */
app.delete(
  "/admin/comments/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid comment id" });
      }

      const result = await pool.query(
        "DELETE FROM comments WHERE id = $1",
        [id]
      );
      res.json({ deleted: result.rowCount > 0 });
    } catch (err) {
      console.error("ADMIN DELETE COMMENT ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- ADMIN: DELETE ITEM ---------- */
app.delete(
  "/admin/items/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid item id" });
      }

      const result = await pool.query(
        "DELETE FROM market_items WHERE id = $1",
        [id]
      );
      res.json({ deleted: result.rowCount > 0 });
    } catch (err) {
      console.error("ADMIN DELETE ITEM ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- ADMIN: DELETE ROOM ---------- */
app.delete(
  "/admin/rooms/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid room id" });
      }

      const result = await pool.query("DELETE FROM rooms WHERE id = $1", [
        id,
      ]);
      res.json({ deleted: result.rowCount > 0 });
    } catch (err) {
      console.error("ADMIN DELETE ROOM ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- ADMIN: CREATE ROOM ---------- */
app.post(
  "/admin/rooms",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { name, memberIds } = req.body;
      if (!name || !name.trim()) {
        return res.status(400).json({ message: "Room name required" });
      }

      const members = Array.isArray(memberIds) ? memberIds : [];
      const uniqueMembers = Array.from(
        new Set(members.map((id) => Number(id)))
      ).filter((id) => Number.isFinite(id));

      const result = await pool.query(
        "INSERT INTO rooms (name, created_by) VALUES ($1, $2) RETURNING id",
        [name.trim(), req.user.id]
      );

      const roomId = result.rows[0].id;

      await Promise.all(
        uniqueMembers.map((id) =>
          pool.query(
            `
            INSERT INTO room_members (room_id, user_id)
            VALUES ($1, $2)
            ON CONFLICT (room_id, user_id) DO NOTHING
            `,
            [roomId, id]
          )
        )
      );

      res.json({ id: roomId });
    } catch (err) {
      console.error("ADMIN CREATE ROOM ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- POSTS: FEED ---------- */
app.get("/posts", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const search = (req.query.search || "").toString().trim();
    const sort = (req.query.sort || "recent").toString();
    const time = (req.query.time || "all").toString();
    const start = (req.query.start || "").toString();
    const end = (req.query.end || "").toString();

    const where = [];
    const params = [userId];
    let idx = 2;

    if (search) {
      where.push(`(p.content ILIKE $${idx} OR u.name ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx += 1;
    }

    if (time === "24h") {
      where.push(`p.created_at >= NOW() - INTERVAL '24 hours'`);
    } else if (time === "7d") {
      where.push(`p.created_at >= NOW() - INTERVAL '7 days'`);
    } else if (time === "30d") {
      where.push(`p.created_at >= NOW() - INTERVAL '30 days'`);
    }

    if (start) {
      where.push(`p.created_at >= $${idx}`);
      params.push(start);
      idx += 1;
    }
    if (end) {
      where.push(`p.created_at <= $${idx}`);
      params.push(end);
      idx += 1;
    }

    const sortSql =
      sort === "oldest"
        ? "p.created_at ASC"
        : sort === "likes"
        ? "likes DESC"
        : "p.created_at DESC";

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const result = await pool.query(
      `
      SELECT
        p.id,
        p.content,
        p.created_at,
        u.name,
        COALESCE(l.like_count, 0)::int AS likes,
        CASE WHEN ul.user_id IS NULL THEN false ELSE true END AS liked,
        COALESCE(
          ARRAY_AGG(pi.image_url ORDER BY pi.created_at ASC)
          FILTER (WHERE pi.image_url IS NOT NULL),
          ARRAY[]::text[]
        ) AS images
      FROM posts p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN (
        SELECT post_id, COUNT(*) AS like_count
        FROM likes
        GROUP BY post_id
      ) l ON l.post_id = p.id
      LEFT JOIN likes ul ON ul.post_id = p.id AND ul.user_id = $1
      LEFT JOIN post_images pi ON pi.post_id = p.id
      ${whereSql}
      GROUP BY p.id, u.id, l.like_count, ul.user_id
      ORDER BY ${sortSql}
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    console.error("GET POSTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- POSTS: CREATE ---------- */
app.post("/posts", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const images = Array.isArray(req.body.images)
      ? req.body.images
      : [];
    const rawImage =
      req.body.imageUrl ?? req.body.pic ?? req.body.image;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Content required" });
    }

    const result = await pool.query(
      "INSERT INTO posts (user_id, content) VALUES ($1,$2) RETURNING id",
      [req.user.id, content.trim()]
    );

    const postId = result.rows[0].id;
    const imageValues = images
      .map((img) => normalizeImageUrl(String(img)))
      .filter((img) => img && img.length > 0);

    if (imageValues.length > 0) {
      await Promise.all(
        imageValues.map((url) =>
          pool.query(
            `
            INSERT INTO post_images (post_id, image_url)
            VALUES ($1, $2)
            `,
            [postId, url]
          )
        )
      );
    } else if (rawImage) {
      await pool.query(
        `
        INSERT INTO post_images (post_id, image_url)
        VALUES ($1, $2)
        `,
        [postId, normalizeImageUrl(String(rawImage))]
      );
    }

    res.json({ id: postId });
  } catch (err) {
    console.error("CREATE POST ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MISC: LOST & FOUND ---------- */
app.get("/misc/lost-found", authMiddleware, async (req, res) => {
  try {
    const search = (req.query.search || "").toString().trim();
    const sort = (req.query.sort || "recent").toString();
    const time = (req.query.time || "all").toString();
    const status = (req.query.status || "all").toString();
    const start = (req.query.start || "").toString();
    const end = (req.query.end || "").toString();

    const where = [];
    const params = [];
    let idx = 1;

    if (search) {
      where.push(`(l.title ILIKE $${idx} OR l.description ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx += 1;
    }
    if (status !== "all") {
      where.push(`l.status = $${idx}`);
      params.push(status);
      idx += 1;
    }
    if (time === "24h") {
      where.push(`l.created_at >= NOW() - INTERVAL '24 hours'`);
    } else if (time === "7d") {
      where.push(`l.created_at >= NOW() - INTERVAL '7 days'`);
    } else if (time === "30d") {
      where.push(`l.created_at >= NOW() - INTERVAL '30 days'`);
    }
    if (start) {
      where.push(`l.created_at >= $${idx}`);
      params.push(start);
      idx += 1;
    }
    if (end) {
      where.push(`l.created_at <= $${idx}`);
      params.push(end);
      idx += 1;
    }

    const sortSql =
      sort === "oldest" ? "l.created_at ASC" : "l.created_at DESC";
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const admin = await isAdminUser(req.user.id);

    const result = await pool.query(
      `
      SELECT
        l.id,
        l.title,
        l.description,
        l.location,
        l.status,
        l.is_anonymous,
        l.created_at,
        u.id AS user_id,
        u.name AS user_name
      FROM lost_found l
      JOIN users u ON u.id = l.user_id
      ${whereSql}
      ORDER BY ${sortSql}
      `,
      params
    );

    const rows = result.rows.map((row) => ({
      ...row,
      user_name: row.is_anonymous && !admin ? null : row.user_name,
    }));

    res.json(rows);
  } catch (err) {
    console.error("MISC LOST FOUND ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/misc/lost-found", authMiddleware, async (req, res) => {
  try {
    const { title, description, location, status, isAnonymous } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title required" });
    }
    if (!status || !["lost", "found"].includes(status)) {
      return res.status(400).json({ message: "Status required" });
    }

    const result = await pool.query(
      `
      INSERT INTO lost_found
        (user_id, title, description, location, status, is_anonymous)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
      `,
      [
        req.user.id,
        title.trim(),
        description ? description.trim() : null,
        location ? location.trim() : null,
        status,
        Boolean(isAnonymous),
      ]
    );

    res.json({ id: result.rows[0].id });
  } catch (err) {
    console.error("MISC LOST FOUND CREATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- MISC: COMPLAINTS ---------- */
app.get("/misc/complaints", authMiddleware, async (req, res) => {
  try {
    const search = (req.query.search || "").toString().trim();
    const sort = (req.query.sort || "recent").toString();
    const time = (req.query.time || "all").toString();
    const start = (req.query.start || "").toString();
    const end = (req.query.end || "").toString();

    const where = [];
    const params = [];
    let idx = 1;

    if (search) {
      where.push(
        `(c.subject ILIKE $${idx} OR c.description ILIKE $${idx})`
      );
      params.push(`%${search}%`);
      idx += 1;
    }
    if (time === "24h") {
      where.push(`c.created_at >= NOW() - INTERVAL '24 hours'`);
    } else if (time === "7d") {
      where.push(`c.created_at >= NOW() - INTERVAL '7 days'`);
    } else if (time === "30d") {
      where.push(`c.created_at >= NOW() - INTERVAL '30 days'`);
    }
    if (start) {
      where.push(`c.created_at >= $${idx}`);
      params.push(start);
      idx += 1;
    }
    if (end) {
      where.push(`c.created_at <= $${idx}`);
      params.push(end);
      idx += 1;
    }

    const sortSql =
      sort === "oldest" ? "c.created_at ASC" : "c.created_at DESC";
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const admin = await isAdminUser(req.user.id);

    const result = await pool.query(
      `
      SELECT
        c.id,
        c.subject,
        c.description,
        c.is_anonymous,
        c.created_at,
        u.id AS user_id,
        u.name AS user_name
      FROM complaints c
      JOIN users u ON u.id = c.user_id
      ${whereSql}
      ORDER BY ${sortSql}
      `,
      params
    );

    const rows = result.rows.map((row) => ({
      ...row,
      user_name: row.is_anonymous && !admin ? null : row.user_name,
    }));

    res.json(rows);
  } catch (err) {
    console.error("MISC COMPLAINTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/misc/complaints", authMiddleware, async (req, res) => {
  try {
    const { subject, description, isAnonymous } = req.body;
    if (!subject || !subject.trim()) {
      return res.status(400).json({ message: "Subject required" });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: "Description required" });
    }

    const result = await pool.query(
      `
      INSERT INTO complaints
        (user_id, subject, description, is_anonymous)
      VALUES ($1, $2, $3, $4)
      RETURNING id
      `,
      [
        req.user.id,
        subject.trim(),
        description.trim(),
        Boolean(isAnonymous),
      ]
    );

    res.json({ id: result.rows[0].id });
  } catch (err) {
    console.error("MISC COMPLAINTS CREATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- ADMIN: DELETE LOST/FOUND & COMPLAINT ---------- */
app.delete(
  "/admin/lost-found/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid id" });
      }

      const result = await pool.query(
        "DELETE FROM lost_found WHERE id = $1",
        [id]
      );
      res.json({ deleted: result.rowCount > 0 });
    } catch (err) {
      console.error("ADMIN DELETE LOST FOUND ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

app.delete(
  "/admin/complaints/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid id" });
      }

      const result = await pool.query(
        "DELETE FROM complaints WHERE id = $1",
        [id]
      );
      res.json({ deleted: result.rowCount > 0 });
    } catch (err) {
      console.error("ADMIN DELETE COMPLAINT ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ---------- COMMENTS: LIST ---------- */
app.get("/posts/:postId/comments", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT c.id, c.content, c.created_at, u.name
      FROM comments c
      JOIN users u ON u.id = c.user_id
      WHERE c.post_id = $1
      ORDER BY c.created_at ASC
      `,
      [req.params.postId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("GET COMMENTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- COMMENTS: CREATE ---------- */
app.post("/posts/:postId/comments", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Content required" });
    }

    await pool.query(
      "INSERT INTO comments (post_id, user_id, content) VALUES ($1,$2,$3)",
      [req.params.postId, req.user.id, content.trim()]
    );

    res.json({ ok: true });
  } catch (err) {
    console.error("CREATE COMMENT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------- LIKES: TOGGLE ---------- */
app.post("/posts/:postId/like", authMiddleware, async (req, res) => {
  try {
    const postId = req.params.postId;
    const userId = req.user.id;

    const existing = await pool.query(
      "SELECT id FROM likes WHERE post_id = $1 AND user_id = $2",
      [postId, userId]
    );

    if (existing.rows.length > 0) {
      await pool.query(
        "DELETE FROM likes WHERE post_id = $1 AND user_id = $2",
        [postId, userId]
      );
      return res.json({ liked: false });
    }

    await pool.query(
      "INSERT INTO likes (post_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",
      [postId, userId]
    );

    res.json({ liked: true });
  } catch (err) {
    console.error("TOGGLE LIKE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});


/* ---------- SOCKET AUTH ---------- */
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    socket.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

/* ---------- SOCKET EVENTS ---------- */
io.on("connection", (socket) => {
  socket.join(`user:${socket.user.id}`);

  socket.on("join_room", async ({ roomId }) => {
    const id = Number(roomId);
    if (!Number.isFinite(id)) return;

    const isMember = await pool.query(
      "SELECT 1 FROM room_members WHERE room_id = $1 AND user_id = $2",
      [id, socket.user.id]
    );
    if (isMember.rows.length === 0) return;

    socket.join(`room:${id}`);
  });

  socket.on("send_message", async ({ to, content }) => {
    const fromId = Number(socket.user?.id);
    const toId = Number(to);
    if (!Number.isFinite(fromId)) return;
    if (!Number.isFinite(toId) || !content || !content.trim()) return;

    const userCheck = await pool.query(
      "SELECT id FROM users WHERE id = $1",
      [toId]
    );
    if (userCheck.rows.length === 0) return;

    await pool.query(
      `
      INSERT INTO conversations (user1_id, user2_id)
      VALUES (LEAST($1::int, $2::int), GREATEST($1::int, $2::int))
      ON CONFLICT (user1_id, user2_id) DO NOTHING
      `,
      [fromId, toId]
    );

    const result = await pool.query(
      "INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1,$2,$3) RETURNING created_at",
      [fromId, toId, content]
    );

    const payload = {
      from: fromId,
      to: toId,
      content,
      created_at: result.rows[0].created_at,
    };

    io.to(`user:${fromId}`).emit("receive_message", payload);
    io.to(`user:${toId}`).emit("receive_message", payload);
  });

  socket.on("send_room_message", async ({ roomId, content }) => {
    const id = Number(roomId);
    if (!Number.isFinite(id) || !content || !content.trim()) return;

    const isMember = await pool.query(
      "SELECT 1 FROM room_members WHERE room_id = $1 AND user_id = $2",
      [id, socket.user.id]
    );
    if (isMember.rows.length === 0) return;

    const result = await pool.query(
      "INSERT INTO room_messages (room_id, sender_id, content) VALUES ($1,$2,$3) RETURNING created_at",
      [id, socket.user.id, content]
    );

    io.to(`room:${id}`).emit("receive_room_message", {
      room_id: id,
      sender_id: socket.user.id,
      content,
      created_at: result.rows[0].created_at,
    });
  });
});

/* ---------- START SERVER ---------- */
server.listen(4000, () => {
  console.log("API + WebSocket running on 4000");
});



/* ---------- CHAT HISTORY ---------- */
app.get("/chat/:userId", authMiddleware, async (req, res) => {
  const me = req.user.id;
  const other = req.params.userId;

  if (!other || Number.isNaN(Number(other))) {
    return res.status(400).json({ message: "Invalid user id" });
  }

  const result = await pool.query(
    `
    SELECT sender_id, receiver_id, content, created_at
    FROM messages
    WHERE (sender_id=$1 AND receiver_id=$2)
       OR (sender_id=$2 AND receiver_id=$1)
    ORDER BY created_at ASC
    `,
    [me, other]
  );

  res.json(result.rows);
});
