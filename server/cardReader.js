const { spawn } = require("child_process");
const path = require("path");

const SCRIPT_PATH = path.join(__dirname, "..", "poll-lf-id.sh");

let activeChild = null;

// Runs poll-lf-id.sh, resolving with the scanned card ID (or rejecting on
// timeout/cancel/error). Only one poll can run at a time since the
// Proxmark3 is a single exclusive USB device.
function startPoll({ onDetected } = {}) {
  if (activeChild) {
    return Promise.reject(new Error("A card poll is already in progress"));
  }

  return new Promise((resolve, reject) => {
    const child = spawn(SCRIPT_PATH, [], { cwd: path.join(__dirname, "..") });
    activeChild = child;

    let stdout = "";
    let settled = false;

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      activeChild = null;
      reject(err);
    });

    child.on("close", (code) => {
      activeChild = null;
      if (settled) return;
      settled = true;

      // poll-lf-id.sh emits a terminal bell (\a) immediately before the ID
      // line with no separating newline, which lands on the same line here
      // and needs to be stripped along with any other stray control chars.
      const lines = stdout
        .split("\n")
        .map((l) => l.replace(/[\x00-\x1f\x7f]/g, "").trim())
        .filter(Boolean);
      const id = lines[lines.length - 1];

      if (code === 0 && id) {
        if (onDetected) onDetected(id);
        resolve(id);
      } else {
        reject(new Error("timeout"));
      }
    });
  });
}

function cancelPoll() {
  if (activeChild) {
    activeChild.kill("SIGTERM");
    activeChild = null;
    return true;
  }
  return false;
}

function isPolling() {
  return activeChild !== null;
}

module.exports = { startPoll, cancelPoll, isPolling };
