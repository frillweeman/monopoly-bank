import { useState } from "react";
import { api } from "../lib/api.js";

function cardFor(cards, entity_type, entity_id) {
  return cards.find(
    (c) => c.entity_type === entity_type && (c.entity_id ?? null) === (entity_id ?? null)
  );
}

function RegisterCardButton({ label, entityType, entityId, cards, refresh }) {
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(null);
  const existing = cardFor(cards, entityType, entityId);

  async function register() {
    setWaiting(true);
    setError(null);
    try {
      await api.registerCard(entityType, entityId);
      refresh();
    } catch (err) {
      setError(err.message === "timeout" ? "No tap came through — try again." : err.message);
    } finally {
      setWaiting(false);
    }
  }

  return (
    <div className="register-card-row">
      <button className="btn secondary" onClick={register} disabled={waiting}>
        {waiting ? "Waiting for tap…" : existing ? `Re-tap to change ${label} card` : `Tap a card for ${label}`}
      </button>
      {existing && <span className="card-id-chip">card {existing.card_id}</span>}
      {waiting && (
        <button className="btn tiny" onClick={() => api.cancelCardWait()}>
          Cancel
        </button>
      )}
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}

function PlayerRow({ player, cards, refresh }) {
  async function uploadPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    await api.uploadPhoto(player.id, file);
    refresh();
  }

  async function remove() {
    if (!confirm(`Remove ${player.name} from this game?`)) return;
    await api.deletePlayer(player.id);
    refresh();
  }

  return (
    <div className="player-setup-row">
      <div className="player-setup-photo">
        {player.photo_path ? (
          <img src={player.photo_path} alt="" />
        ) : (
          <span className="photo-placeholder">{player.name[0]?.toUpperCase()}</span>
        )}
        <label className="photo-upload-label">
          Photo
          <input type="file" accept="image/*" onChange={uploadPhoto} hidden />
        </label>
      </div>
      <div className="player-setup-info">
        <div className="player-setup-name">
          {player.name} <span className="player-setup-balance">${player.balance} on hand</span>
        </div>
        <RegisterCardButton
          label={player.name}
          entityType="player"
          entityId={player.id}
          cards={cards}
          refresh={refresh}
        />
      </div>
      <button className="btn tiny danger" onClick={remove}>
        Remove
      </button>
    </div>
  );
}

export default function Setup({ state, refresh, goToBoard }) {
  const [name, setName] = useState("");
  const [balance, setBalance] = useState(1500);

  async function addPlayer(e) {
    e.preventDefault();
    if (!name.trim()) return;
    await api.addPlayer(name.trim(), Number(balance) || 0);
    setName("");
    refresh();
  }

  async function resetGame() {
    if (!confirm("Start a new game? This clears every player, card, and past transaction.")) return;
    await api.resetGame();
    refresh();
  }

  return (
    <div className="screen setup-screen">
      <section className="setup-section">
        <div className="setup-section-eyebrow">Players</div>
        {state.players.length === 0 && (
          <p className="setup-empty">Add each player below, then tap a card to link it to them.</p>
        )}
        {state.players.map((p) => (
          <PlayerRow key={p.id} player={p} cards={state.cards} refresh={refresh} />
        ))}
        <form className="add-player-form" onSubmit={addPlayer}>
          <input
            placeholder="Player name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <label className="inline-field">
            <span>Starting cash</span>
            <input
              type="number"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
            />
          </label>
          <button className="btn primary" type="submit">
            Add player
          </button>
        </form>
      </section>

      <section className="setup-section">
        <div className="setup-section-eyebrow">Bank &amp; Fines cards</div>
        <p className="setup-hint">
          The Bank and the Fines pot each need their own card too, since either one can be the payer.
        </p>
        <RegisterCardButton label="the Bank" entityType="bank" entityId={null} cards={state.cards} refresh={refresh} />
        <RegisterCardButton label="the Fines pot" entityType="pot" entityId={null} cards={state.cards} refresh={refresh} />
      </section>

      <section className="setup-section setup-section-actions">
        {state.players.length > 0 && (
          <button className="btn primary" onClick={goToBoard}>
            Go to the board →
          </button>
        )}
        <button className="btn danger" onClick={resetGame}>
          Start a new game
        </button>
      </section>
    </div>
  );
}
