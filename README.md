# Monopoly Bank

A digital banker for Monopoly night. Players tap physical RFID/NFC cards to pay each other, the bank, or the fines pot — no more counting paper money.

## Structure

- `client/` — React web app (the Board view players interact with)
- `server/` — Express + SQLite API, WebSocket updates, and the RFID card reader integration
- `poll-lf-id.sh` / `lib.sh` — shell helpers the server uses to talk to the card reader

## Running it

```bash
# server
cd server
npm install
npm start

# client (separate terminal)
cd client
npm install
npm run dev
```

The client talks to the server over HTTP + WebSocket for live balance/transaction updates.
