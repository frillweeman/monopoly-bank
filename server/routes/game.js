const express = require("express");
const db = require("../db");

function makeRouter(broadcast) {
  const router = express.Router();

  router.get("/state", (req, res) => {
    res.json({
      players: db.prepare("SELECT * FROM players ORDER BY id").all(),
      pot: db.prepare("SELECT * FROM pot WHERE id = 1").get(),
      cards: db.prepare("SELECT * FROM cards").all(),
      transactions: db
        .prepare("SELECT * FROM transactions ORDER BY id DESC LIMIT 200")
        .all(),
    });
  });

  router.post("/reset", (req, res) => {
    // Bank and Fines cards are physical cards taped to the board, not tied to
    // any one game's roster, so they survive a reset. Player cards can't:
    // once players are wiped and the id sequence restarts, a stale player
    // card would silently reattach to whichever new player recycles that id.
    db.exec(`
      DELETE FROM transactions;
      DELETE FROM cards WHERE entity_type = 'player';
      DELETE FROM players;
      UPDATE pot SET balance = 0 WHERE id = 1;
      DELETE FROM sqlite_sequence WHERE name IN ('players', 'transactions');
    `);
    broadcast({ type: "state-changed" });
    res.status(204).end();
  });

  return router;
}

module.exports = makeRouter;
