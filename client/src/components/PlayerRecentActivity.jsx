import { useEffect, useState } from "react";
import { relativeTime } from "../lib/time.js";
import { entityLabel, involvesPlayer } from "../lib/entities.js";

const COLLAPSED_COUNT = 3;
const EXPANDED_COUNT = 20;

function describeTxn(txn, playerId, players) {
  const isSender = txn.from_type === "player" && txn.from_id === playerId;
  const other = isSender
    ? entityLabel(txn.to_type, txn.to_id, players)
    : entityLabel(txn.from_type, txn.from_id, players);
  return {
    ...txn,
    isSender,
    other,
    sign: isSender ? "-" : "+",
  };
}

export default function PlayerRecentActivity({ player, transactions, players }) {
  const [expanded, setExpanded] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 20000);
    return () => clearInterval(interval);
  }, []);

  const relevant = transactions.filter((t) => involvesPlayer(t, player.id));
  const visible = (expanded ? relevant.slice(0, EXPANDED_COUNT) : relevant.slice(0, COLLAPSED_COUNT)).map(
    (t) => describeTxn(t, player.id, players)
  );

  if (relevant.length === 0) {
    return <div className="player-activity empty">No activity yet</div>;
  }

  return (
    <div className="player-activity">
      <ul>
        {visible.map((t) => (
          <li key={t.id} className={t.voided ? "voided" : ""}>
            <span className={`amount ${t.isSender ? "out" : "in"}`}>
              {t.sign}${t.amount}
            </span>
            <span className="counterparty">{t.isSender ? `to ${t.other}` : `from ${t.other}`}</span>
            <span className="when">{relativeTime(t.created_at)}</span>
            {Boolean(t.voided) && <span className="voided-tag">voided</span>}
          </li>
        ))}
      </ul>
      {relevant.length > COLLAPSED_COUNT && (
        <button className="btn tiny link" onClick={() => setExpanded((e) => !e)}>
          {expanded ? "Show less" : `Show ${Math.min(relevant.length, EXPANDED_COUNT) - COLLAPSED_COUNT} more`}
        </button>
      )}
    </div>
  );
}
