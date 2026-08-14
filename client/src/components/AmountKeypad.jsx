import { useEffect, useState } from "react";
import MoneyDigits from "./MoneyDigits.jsx";

const QUICK_AMOUNTS = [1, 5, 10, 20, 50, 100, 500];

export default function AmountKeypad({
  recipient,
  amount,
  setAmount,
  onSend,
  onCancel,
  potBalance,
  players,
  onPayoutFines,
}) {
  const [payoutMode, setPayoutMode] = useState(false);
  const numericAmount = Number(amount) || 0;
  const isFines = recipient.type === "pot";
  const canPayout = isFines && potBalance > 0;

  function tapDigit(d) {
    if (amount === "0") setAmount(d);
    else if (amount.length < 7) setAmount(amount + d);
  }

  function backspace() {
    setAmount(amount.slice(0, -1) || "0");
  }

  function confirm() {
    if (numericAmount > 0) onSend(numericAmount);
  }

  useEffect(() => {
    function handleKey(e) {
      if (payoutMode) {
        if (e.key === "Escape") {
          e.preventDefault();
          setPayoutMode(false);
        }
        return;
      }
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        tapDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      } else if (e.key === "Enter") {
        e.preventDefault();
        confirm();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  if (payoutMode) {
    return (
      <>
      <div className="keypad-backdrop" onClick={onCancel} />
      <div className="keypad-panel">
        <div className="keypad-target">
          <span className="keypad-target-label">Payout from Fines</span>
          <span className="keypad-target-name">Tap a player</span>
        </div>

        <div className="keypad-readout">
          <MoneyDigits value={potBalance} size="lg" />
        </div>

        <div className="payout-player-list">
          {players.map((p) => (
            <button
              key={p.id}
              className="btn payout-player"
              onClick={() => onPayoutFines(p)}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="keypad-actions">
          <button className="btn secondary full-width" onClick={() => setPayoutMode(false)}>
            Back <kbd>Esc</kbd>
          </button>
        </div>
      </div>
      </>
    );
  }

  return (
    <>
    <div className="keypad-backdrop" onClick={onCancel} />
    <div className="keypad-panel">
      <div className="keypad-target">
        <span className="keypad-target-label">Pay in to</span>
        <span className="keypad-target-name">{recipient.name}</span>
      </div>

      <div className="keypad-readout">
        <MoneyDigits value={numericAmount} size="lg" />
      </div>

      {canPayout && (
        <button
          className="btn payout-toggle full-width"
          onClick={() => setPayoutMode(true)}
        >
          Payout to Player
        </button>
      )}

      <div className="quick-amounts">
        {QUICK_AMOUNTS.map((q) => (
          <button key={q} className="btn quick-amount" onClick={() => setAmount(String(q))}>
            ${q}
          </button>
        ))}
      </div>

      <div className="keypad-grid">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].map((k) => {
          if (k === "clear") {
            return (
              <button key={k} className="keypad-btn keypad-btn-alt" onClick={() => setAmount("0")}>
                C
              </button>
            );
          }
          if (k === "back") {
            return (
              <button key={k} className="keypad-btn keypad-btn-alt" onClick={backspace}>
                ⌫
              </button>
            );
          }
          return (
            <button key={k} className="keypad-btn" onClick={() => tapDigit(k)}>
              {k}
            </button>
          );
        })}
      </div>

      <div className="keypad-actions">
        <button className="btn secondary" onClick={onCancel}>
          Cancel <kbd>Esc</kbd>
        </button>
        <button className="btn primary large" disabled={numericAmount <= 0} onClick={confirm}>
          Confirm — wait for tap <kbd>Enter</kbd>
        </button>
      </div>
    </div>
    </>
  );
}
