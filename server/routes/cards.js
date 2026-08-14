const express = require("express");
const db = require("../db");
const cardReader = require("../cardReader");

function makeRouter(broadcast) {
  const router = express.Router();

  router.get("/", (req, res) => {
    res.json(db.prepare("SELECT * FROM cards").all());
  });

  // Wait for a card tap and register it to the given entity, overwriting
  // any previous mapping for that card.
  router.post("/register", async (req, res) => {
    const { entity_type, entity_id } = req.body;
    if (!["player", "bank", "pot"].includes(entity_type)) {
      return res.status(400).json({ error: "invalid entity_type" });
    }
    if (cardReader.isPolling()) {
      return res.status(409).json({ error: "already waiting for a card" });
    }

    broadcast({ type: "waiting-for-card" });
    try {
      const cardId = await cardReader.startPoll({
        onDetected: (id) => broadcast({ type: "card-detected", cardId: id }),
      });

      db.prepare(
        `INSERT INTO cards (card_id, entity_type, entity_id)
         VALUES (?, ?, ?)
         ON CONFLICT(card_id) DO UPDATE SET entity_type = excluded.entity_type, entity_id = excluded.entity_id`
      ).run(cardId, entity_type, entity_id ?? null);

      broadcast({ type: "state-changed" });
      res.json({ card_id: cardId, entity_type, entity_id: entity_id ?? null });
    } catch (err) {
      broadcast({ type: "card-timeout" });
      res.status(408).json({ error: err.message });
    }
  });

  router.post("/cancel", (req, res) => {
    const cancelled = cardReader.cancelPoll();
    res.json({ cancelled });
  });

  router.delete("/:cardId", (req, res) => {
    db.prepare("DELETE FROM cards WHERE card_id = ?").run(req.params.cardId);
    broadcast({ type: "state-changed" });
    res.status(204).end();
  });

  return router;
}

module.exports = makeRouter;
