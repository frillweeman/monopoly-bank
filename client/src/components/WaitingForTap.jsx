import { useEffect } from "react";
import { api } from "../lib/api.js";

export default function WaitingForTap({ recipient, amount, waitStatus, onDismiss }) {
  const isError = waitStatus && typeof waitStatus === "object";

  async function cancel() {
    await api.cancelTransactionWait().catch(() => {});
    onDismiss();
  }

  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        isError ? onDismiss() : cancel();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  return (
    <div className="waiting-overlay">
      <div className={`waiting-card ${isError ? "is-error" : ""}`}>
        {isError ? (
          <>
            <div className="waiting-stamp error-stamp">DECLINED</div>
            <p>{waitStatus.error}</p>
            <button className="btn primary" onClick={onDismiss} autoFocus>
              OK <kbd>Esc</kbd>
            </button>
          </>
        ) : (
          <>
            <div className="waiting-coin" aria-hidden="true">
              <span>$</span>
            </div>
            <p>
              Waiting for the paying card to tap
              <br />
              <strong>${amount}</strong> to <strong>{recipient?.name}</strong>
            </p>
            <button className="btn secondary" onClick={cancel}>
              Cancel <kbd>Esc</kbd>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
