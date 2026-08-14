async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: options.body instanceof FormData ? {} : { "Content-Type": "application/json" },
    ...options,
    body:
      options.body instanceof FormData
        ? options.body
        : options.body
        ? JSON.stringify(options.body)
        : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    let error;
    try {
      error = JSON.parse(text).error;
    } catch {
      error = text;
    }
    throw new Error(error || `Request failed: ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getState: () => request("/game/state"),
  resetGame: () => request("/game/reset", { method: "POST" }),

  addPlayer: (name, startingBalance) =>
    request("/players", { method: "POST", body: { name, startingBalance } }),
  deletePlayer: (id) => request(`/players/${id}`, { method: "DELETE" }),
  uploadPhoto: (id, file) => {
    const form = new FormData();
    form.append("photo", file);
    return request(`/players/${id}/photo`, { method: "POST", body: form });
  },

  registerCard: (entity_type, entity_id) =>
    request("/cards/register", { method: "POST", body: { entity_type, entity_id } }),
  cancelCardWait: () => request("/cards/cancel", { method: "POST" }),
  deleteCard: (cardId) => request(`/cards/${cardId}`, { method: "DELETE" }),

  sendPending: (to_type, to_id, amount, label) =>
    request("/transactions/pending", { method: "POST", body: { to_type, to_id, amount, label } }),
  cancelTransactionWait: () => request("/transactions/cancel", { method: "POST" }),
  passGo: (player_id, amount) =>
    request("/transactions/pass-go", { method: "POST", body: { player_id, amount } }),
  payoutPot: (player_id) =>
    request("/transactions/pot-payout", { method: "POST", body: { player_id } }),
  undoLast: () => request("/transactions/undo-last", { method: "POST" }),
};
