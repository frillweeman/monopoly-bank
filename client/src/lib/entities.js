export function entityLabel(type, id, players) {
  if (type === "bank") return "Bank";
  if (type === "pot") return "Fines";
  const player = players.find((p) => p.id === id);
  return player ? player.name : "Unknown player";
}

export function involvesPlayer(txn, playerId) {
  return (
    (txn.from_type === "player" && txn.from_id === playerId) ||
    (txn.to_type === "player" && txn.to_id === playerId)
  );
}
