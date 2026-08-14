const express = require("express");
const db = require("../db");
const cardReader = require("../cardReader");

function adjustBalance(type, id, delta) {
  if (delta === 0) return;
  if (type === "player") {
    db.prepare("UPDATE players SET balance = balance + ? WHERE id = ?").run(
      delta,
      id
    );
  } else if (type === "pot") {
    db.prepare("UPDATE pot SET balance = balance + ? WHERE id = 1").run(delta);
  }
  // bank has no stored balance: unlimited supply, transactions vanish into it
}

function resolveCard(cardId) {
  return db.prepare("SELECT * FROM cards WHERE card_id = ?").get(cardId);
}

// Bank has unlimited supply; players and the pot can only pay out what they
// actually hold (mortgaging happens before a player would go negative).
function getBalance(type, id) {
  if (type === "bank") return Infinity;
  if (type === "pot") return db.prepare("SELECT balance FROM pot WHERE id = 1").get().balance;
  return db.prepare("SELECT balance FROM players WHERE id = ?").get(id).balance;
}

function insertTransaction({ from_type, from_id, to_type, to_id, amount, label }) {
  const info = db
    .prepare(
      `INSERT INTO transactions (from_type, from_id, to_type, to_id, amount, label)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(from_type, from_id ?? null, to_type, to_id ?? null, amount, label ?? null);
  return db.prepare("SELECT * FROM transactions WHERE id = ?").get(info.lastInsertRowid);
}

function fullState() {
  return {
    players: db.prepare("SELECT * FROM players ORDER BY id").all(),
    pot: db.prepare("SELECT * FROM pot WHERE id = 1").get(),
    transactions: db
      .prepare("SELECT * FROM transactions ORDER BY id DESC LIMIT 200")
      .all(),
  };
}

function makeRouter(broadcast) {
  const router = express.Router();

  router.get("/", (req, res) => {
    const limit = Number(req.query.limit) || 200;
    res.json(
      db
        .prepare("SELECT * FROM transactions ORDER BY id DESC LIMIT ?")
        .all(limit)
    );
  });

  // Recipient + amount are already chosen client-side; this waits for the
  // paying party's card tap to resolve who the sender is, then applies it.
  router.post("/pending", async (req, res) => {
    const { to_type, to_id, amount, label } = req.body;
    if (!["player", "bank", "pot"].includes(to_type)) {
      return res.status(400).json({ error: "invalid to_type" });
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ error: "amount must be a positive number" });
    }
    if (cardReader.isPolling()) {
      return res.status(409).json({ error: "already waiting for a card" });
    }

    broadcast({ type: "waiting-for-card" });
    let cardId;
    try {
      cardId = await cardReader.startPoll({
        onDetected: (id) => broadcast({ type: "card-detected", cardId: id }),
      });
    } catch (err) {
      broadcast({ type: "card-timeout" });
      return res.status(408).json({ error: "timeout" });
    }

    const card = resolveCard(cardId);
    if (!card) {
      broadcast({ type: "transaction-error", error: "unregistered-card", cardId });
      return res.status(422).json({ error: "unregistered card", cardId });
    }

    const sameEntity =
      card.entity_type === to_type &&
      (card.entity_id ?? null) === (to_id ?? null);
    if (sameEntity) {
      broadcast({ type: "transaction-error", error: "sender-equals-recipient" });
      return res.status(422).json({ error: "sender and recipient are the same" });
    }

    const senderBalance = getBalance(card.entity_type, card.entity_id);
    if (senderBalance < amt) {
      broadcast({
        type: "transaction-error",
        error: "insufficient-funds",
        balance: senderBalance,
      });
      return res.status(422).json({ error: "insufficient funds", balance: senderBalance });
    }

    adjustBalance(card.entity_type, card.entity_id, -amt);
    adjustBalance(to_type, to_id, amt);
    const txn = insertTransaction({
      from_type: card.entity_type,
      from_id: card.entity_id,
      to_type,
      to_id,
      amount: amt,
      label,
    });

    broadcast({ type: "transaction-result", transaction: txn, state: fullState() });
    res.status(201).json({ transaction: txn, state: fullState() });
  });

  router.post("/cancel", (req, res) => {
    const cancelled = cardReader.cancelPoll();
    if (cancelled) broadcast({ type: "card-timeout" });
    res.json({ cancelled });
  });

  router.post("/pass-go", (req, res) => {
    const { player_id, amount } = req.body;
    const amt = Number(amount) || 200;
    const player = db.prepare("SELECT * FROM players WHERE id = ?").get(player_id);
    if (!player) return res.status(404).json({ error: "player not found" });

    adjustBalance("player", player_id, amt);
    const txn = insertTransaction({
      from_type: "bank",
      from_id: null,
      to_type: "player",
      to_id: player_id,
      amount: amt,
      label: "Passed Go",
    });

    broadcast({ type: "transaction-result", transaction: txn, state: fullState() });
    res.status(201).json({ transaction: txn, state: fullState() });
  });

  router.post("/pot-payout", (req, res) => {
    const { player_id } = req.body;
    const player = db.prepare("SELECT * FROM players WHERE id = ?").get(player_id);
    if (!player) return res.status(404).json({ error: "player not found" });

    const potBalance = getBalance("pot", null);
    if (potBalance <= 0) return res.status(422).json({ error: "fines pot is empty" });

    adjustBalance("pot", null, -potBalance);
    adjustBalance("player", player_id, potBalance);
    const txn = insertTransaction({
      from_type: "pot",
      from_id: null,
      to_type: "player",
      to_id: player_id,
      amount: potBalance,
      label: "Fines payout",
    });

    broadcast({ type: "transaction-result", transaction: txn, state: fullState() });
    res.status(201).json({ transaction: txn, state: fullState() });
  });

  router.post("/undo-last", (req, res) => {
    const txn = db
      .prepare(
        "SELECT * FROM transactions WHERE voided = 0 ORDER BY id DESC LIMIT 1"
      )
      .get();
    if (!txn) return res.status(404).json({ error: "nothing to undo" });

    adjustBalance(txn.from_type, txn.from_id, txn.amount);
    adjustBalance(txn.to_type, txn.to_id, -txn.amount);
    db.prepare("UPDATE transactions SET voided = 1 WHERE id = ?").run(txn.id);

    broadcast({ type: "transaction-undone", transactionId: txn.id, state: fullState() });
    res.json({ voided: txn.id, state: fullState() });
  });

  return router;
}

module.exports = makeRouter;
