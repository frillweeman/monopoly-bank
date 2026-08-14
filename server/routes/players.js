const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("../db");

const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `player-${req.params.id}-${Date.now()}${ext}`);
  },
});
const upload = multer({ storage });

function makeRouter(broadcast) {
  const router = express.Router();

  router.get("/", (req, res) => {
    const players = db.prepare("SELECT * FROM players ORDER BY id").all();
    res.json(players);
  });

  router.post("/", (req, res) => {
    const { name, startingBalance } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "name is required" });
    }
    const balance = Number.isFinite(startingBalance) ? startingBalance : 1500;
    const info = db
      .prepare("INSERT INTO players (name, balance) VALUES (?, ?)")
      .run(name.trim(), balance);
    const player = db
      .prepare("SELECT * FROM players WHERE id = ?")
      .get(info.lastInsertRowid);
    broadcast({ type: "state-changed" });
    res.status(201).json(player);
  });

  router.delete("/:id", (req, res) => {
    db.prepare("DELETE FROM players WHERE id = ?").run(req.params.id);
    db.prepare(
      "DELETE FROM cards WHERE entity_type = 'player' AND entity_id = ?"
    ).run(req.params.id);
    broadcast({ type: "state-changed" });
    res.status(204).end();
  });

  router.post("/:id/photo", upload.single("photo"), (req, res) => {
    const player = db
      .prepare("SELECT * FROM players WHERE id = ?")
      .get(req.params.id);
    if (!player) return res.status(404).json({ error: "not found" });

    if (player.photo_path) {
      const oldPath = path.join(uploadDir, path.basename(player.photo_path));
      fs.unlink(oldPath, () => {});
    }

    const relPath = `/uploads/${req.file.filename}`;
    db.prepare("UPDATE players SET photo_path = ? WHERE id = ?").run(
      relPath,
      req.params.id
    );
    broadcast({ type: "state-changed" });
    res.json({ photo_path: relPath });
  });

  return router;
}

module.exports = makeRouter;
