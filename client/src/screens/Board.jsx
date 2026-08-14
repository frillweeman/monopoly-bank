import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import RecipientTile from "../components/RecipientTile.jsx";
import AmountKeypad from "../components/AmountKeypad.jsx";
import WaitingForTap from "../components/WaitingForTap.jsx";
import TransactionLog from "../components/TransactionLog.jsx";

const PLAYER_HOTKEYS = "123456789".split("");

export default function Board({ state, refresh, waitStatus, setWaitStatus }) {
  const [recipient, setRecipient] = useState(null);
  const [amount, setAmount] = useState("0");
  const [flash, setFlash] = useState(null);

  const entities = [
    ...state.players.map((p, i) => ({
      type: "player",
      id: p.id,
      name: p.name,
      photo: p.photo_path,
      balance: p.balance,
      hotkey: PLAYER_HOTKEYS[i],
    })),
    { type: "bank", id: null, name: "Bank", photo: null, balance: null, hotkey: "B" },
    { type: "pot", id: null, name: "Fines", photo: null, balance: state.pot.balance, hotkey: "P" },
  ];

  function selectRecipient(entity) {
    setRecipient(entity);
    setAmount("0");
  }

  function cancelKeypad() {
    setRecipient(null);
    setAmount("0");
  }

  async function send(amt) {
    try {
      await api.sendPending(recipient.type, recipient.id, amt, null);
    } catch {
      // server-side/WS already surfaces the specific error via waitStatus
    }
    setRecipient(null);
    setAmount("0");
  }

  async function passGo(player) {
    await api.passGo(player.id, 200).catch((err) => alert(err.message));
    setFlash(`${player.name} passed Go`);
    refresh();
  }

  async function payoutFines(player) {
    try {
      await api.payoutPot(player.id);
    } catch (err) {
      alert(err.message);
      return;
    }
    setFlash(`Fines paid out to ${player.name}`);
    setRecipient(null);
    refresh();
  }

  async function undoLast() {
    await api.undoLast().catch(() => {});
    refresh();
  }

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(t);
  }, [flash]);

  // Keyboard-first controls so a touchscreen isn't required: a hotkey
  // (1-9 for players, B for Bank, P for Fines) opens the keypad for that
  // recipient; Shift+hotkey pays that player from Go; U undoes the last
  // transaction. Disabled while the keypad or a card wait is active so
  // digit entry there isn't hijacked.
  useEffect(() => {
    function handleKey(e) {
      if (recipient || waitStatus) return;
      const key = e.key.toLowerCase();

      if (e.shiftKey) {
        // e.key gives the shifted symbol (Shift+1 -> "!") on non-numpad rows,
        // so match on e.code (the physical key) instead, which stays
        // "Digit1".."Digit9" regardless of Shift.
        const digitMatch = e.code.match(/^(?:Digit|Numpad)([1-9])$/);
        const idx = digitMatch ? PLAYER_HOTKEYS.indexOf(digitMatch[1]) : -1;
        if (idx !== -1 && state.players[idx]) {
          e.preventDefault();
          passGo(state.players[idx]);
        }
        return;
      }

      if (key === "u") {
        e.preventDefault();
        undoLast();
        return;
      }

      const match = entities.find((en) => en.hotkey && en.hotkey.toLowerCase() === key);
      if (match) {
        e.preventDefault();
        selectRecipient(match);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  return (
    <div className="screen board-screen">
      <div className="board-main">
        <div className="board-section-label">Pay in to</div>
        <div className="recipient-grid">
          {entities.map((e) => (
            <RecipientTile
              key={`${e.type}-${e.id}`}
              entity={e}
              hotkey={e.hotkey}
              selected={recipient && recipient.type === e.type && recipient.id === e.id}
              onSelect={selectRecipient}
              transactions={state.transactions}
              players={state.players}
              onPassGo={passGo}
            />
          ))}
        </div>

        <div className="keyboard-hint">
          <kbd>1-9</kbd> select player <kbd>B</kbd> bank <kbd>P</kbd> fines
          <span className="hint-sep">·</span>
          <kbd>Shift</kbd>+<kbd>1-9</kbd> pass Go
          <span className="hint-sep">·</span>
          <kbd>U</kbd> undo last
        </div>
      </div>

      <aside className="board-ledger">
        <div className="board-section-label">Ledger</div>
        <TransactionLog transactions={state.transactions} players={state.players} refresh={refresh} />
      </aside>

      {flash && <div className="toast">{flash}</div>}

      {recipient && !waitStatus && (
        <AmountKeypad
          recipient={recipient}
          amount={amount}
          setAmount={setAmount}
          onSend={send}
          onCancel={cancelKeypad}
          potBalance={state.pot.balance}
          players={state.players}
          onPayoutFines={payoutFines}
        />
      )}

      {waitStatus && (
        <WaitingForTap
          recipient={recipient}
          amount={amount}
          waitStatus={waitStatus}
          onDismiss={() => {
            setWaitStatus(null);
            setRecipient(null);
          }}
        />
      )}
    </div>
  );
}
