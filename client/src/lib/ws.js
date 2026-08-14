export function connectWs(onMessage) {
  let ws;
  let closedByUs = false;

  function connect() {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onmessage = (event) => {
      try {
        onMessage(JSON.parse(event.data));
      } catch {
        // ignore malformed frames
      }
    };
    ws.onclose = () => {
      if (!closedByUs) setTimeout(connect, 1000);
    };
  }

  connect();

  return () => {
    closedByUs = true;
    ws?.close();
  };
}
