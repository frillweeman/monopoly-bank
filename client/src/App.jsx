import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./lib/api.js";
import { connectWs } from "./lib/ws.js";
import Setup from "./screens/Setup.jsx";
import Board from "./screens/Board.jsx";

export default function App() {
  const [state, setState] = useState(null);
  const [screen, setScreen] = useState("board");
  const [waitStatus, setWaitStatus] = useState(null); // null | "waiting" | { error }
  const beepRef = useRef(null);
  const declineRef = useRef(null);

  // Card-detected (beep) and transaction-error (decline) land in quick
  // succession for a declined tap — keep them mutually exclusive so they
  // never layer, with decline winning since it's the more informative cue.
  function playExclusive(ref, otherRef) {
    const other = otherRef.current;
    if (other && !other.paused) {
      other.pause();
      other.currentTime = 0;
    }
    ref.current?.play().catch(() => {});
  }

  const refresh = useCallback(() => {
    api.getState().then(setState).catch(console.error);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    // Onboard straight into Setup the first time there are no players yet.
    if (state && state.players.length === 0) setScreen("setup");
  }, [state === null]);

  useEffect(() => {
    const disconnect = connectWs((msg) => {
      switch (msg.type) {
        case "waiting-for-card":
          setWaitStatus("waiting");
          break;
        case "card-detected":
          playExclusive(beepRef, declineRef);
          break;
        case "card-timeout":
          setWaitStatus({ error: "No card detected in time." });
          break;
        case "transaction-error":
          playExclusive(declineRef, beepRef);
          setWaitStatus({
            error:
              msg.error === "unregistered-card"
                ? "That card isn't registered to anyone."
                : msg.error === "sender-equals-recipient"
                ? "Sender and recipient can't be the same."
                : msg.error === "insufficient-funds"
                ? `Not enough on hand — only $${msg.balance} available. Mortgage something first.`
                : "Transaction failed.",
          });
          break;
        case "transaction-result":
        case "transaction-undone":
        case "state-changed":
          setWaitStatus(null);
          refresh();
          break;
        default:
          break;
      }
    });
    return disconnect;
  }, [refresh]);

  if (!state) {
    return <div className="loading-screen">Loading...</div>;
  }

  return (
    <div className="app">
      <audio ref={beepRef} src="/beep.wav" preload="auto" />
      <audio ref={declineRef} src="/decline.wav" preload="auto" />
      <header className="app-header">
        <h1>Monopoly Bank</h1>
        <nav>
          <button
            className={screen === "board" ? "nav-btn active" : "nav-btn"}
            onClick={() => setScreen("board")}
          >
            Board
          </button>
          <button
            className={screen === "setup" ? "nav-btn active" : "nav-btn"}
            onClick={() => setScreen("setup")}
          >
            Setup
          </button>
        </nav>
      </header>

      {screen === "setup" ? (
        <Setup state={state} refresh={refresh} goToBoard={() => setScreen("board")} />
      ) : (
        <Board
          state={state}
          refresh={refresh}
          waitStatus={waitStatus}
          setWaitStatus={setWaitStatus}
        />
      )}
    </div>
  );
}
