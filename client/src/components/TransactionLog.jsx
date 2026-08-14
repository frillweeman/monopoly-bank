import { relativeTime } from "../lib/time.js";
import { entityLabel } from "../lib/entities.js";
import { api } from "../lib/api.js";

export default function TransactionLog({ transactions, players, refresh }) {
  const latest = transactions.find((t) => !t.voided);

  async function undo() {
    await api.undoLast().catch((err) => alert(err.message));
    refresh();
  }

  return (
    <div className="transaction-log">
      <div className="transaction-log-header">
        <button className="btn tiny danger" disabled={!latest} onClick={undo}>
          Undo last <kbd>U</kbd>
        </button>
      </div>
      {transactions.length === 0 ? (
        <p className="ledger-empty">Nothing posted yet — the first transfer will show up here.</p>
      ) : (
        <ul>
          {transactions.slice(0, 50).map((t) => (
            <li key={t.id} className={t.voided ? "voided" : ""}>
              <span className="entry-no">№{t.id}</span>
              <span className="from">{entityLabel(t.from_type, t.from_id, players)}</span>
              <span className="arrow">→</span>
              <span className="to">{entityLabel(t.to_type, t.to_id, players)}</span>
              {t.label && <span className="label">{t.label}</span>}
              <span className="when">{relativeTime(t.created_at)}</span>
              <span className="amount">${t.amount}</span>
              {Boolean(t.voided) && <span className="voided-tag">voided</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
