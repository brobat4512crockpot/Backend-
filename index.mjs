// index.mjs
import express from "express";
import cors from "cors";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { Pool } from "pg";

// -------------------------------
// CLOUDINARY KEYS (already provided by you)
cloudinary.config({
  cloud_name: "dinzktzx8",
  api_key: "219382349427335",
  api_secret: "TLHtxFe4YuAn_hJ_yh9iIMivYWA"
});

// -------------------------------
// SUPABASE POSTGRES (already provided by you)
const pool = new Pool({
  connectionString: "postgres://postgres:<your-db-password>@tgdmlcnrdckywnstwgsa.supabase.co:5432/postgres",
  ssl: {
    rejectUnauthorized: false
  }
});

// -------------------------------
// EXPRESS APP
const app = express();

// CORS: allow all origins
app.use(cors());
app.use(express.json());

// Multer setup for in-memory uploads
const storage = multer.memoryStorage();
const upload = multer({ storage });

// -------------------------------
// ROUTES

// Upload post
app.post("/create-post", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image provided" });
    }

    // Upload to Cloudinary
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { resource_type: "image" },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });

    const { caption } = req.body;

    // Save to Supabase
    const query = `
      INSERT INTO posts (image_url, caption)
      VALUES ($1, $2)
      RETURNING *;
    `;
    const values = [result.secure_url, caption || ""];
    const dbRes = await pool.query(query, values);

    res.json({
      message: "Uploaded successfully",
      post: dbRes.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Get all posts
app.get("/posts", async (req, res) => {
  try {
    const dbRes = await pool.query("SELECT * FROM posts ORDER BY created_at DESC");
    res.json(dbRes.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Start server
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
