import MoneyDigits from "./MoneyDigits.jsx";
import PlayerRecentActivity from "./PlayerRecentActivity.jsx";

export default function RecipientTile({
  entity,
  selected,
  onSelect,
  hotkey,
  transactions,
  players,
  onPassGo,
}) {
  const isPlayer = entity.type === "player";

  return (
    <div className={`recipient-card ${entity.type} ${selected ? "selected" : ""}`}>
      <button
        className="recipient-select"
        onClick={() => onSelect(entity)}
        aria-pressed={selected}
      >
        {hotkey && <span className="hotkey-badge">{hotkey}</span>}
        <div className="recipient-photo">
          {entity.photo ? (
            <img src={entity.photo} alt="" />
          ) : entity.type === "bank" ? (
            <span className="recipient-icon">🏦</span>
          ) : entity.type === "pot" ? (
            <span className="recipient-icon">💸</span>
          ) : (
            <span className="photo-placeholder">{entity.name[0]?.toUpperCase()}</span>
          )}
        </div>
        <div className="recipient-name">{entity.name}</div>
        <MoneyDigits
          size="sm"
          value={entity.balance}
          infinite={entity.type === "bank"}
        />
      </button>

      {isPlayer && (
        <>
          <button className="pass-go-btn" onClick={() => onPassGo(entity)}>
            Passed Go <span className="pass-go-amount">+$200</span>
          </button>
          <div className="recipient-ledger">
            <PlayerRecentActivity player={entity} transactions={transactions} players={players} />
          </div>
        </>
      )}
    </div>
  );
}
