#!/usr/bin/env bash
# Poll the reader for an LF (125 kHz) card and print its EM410x ID once presented.
# Uses pm3's continuous reader mode (single connection, no per-poll USB reconnect)
# so detection is near-instant instead of ~1s/attempt. Beeps on detection.
# Gives up after 20s.
# Usage: ./poll-lf-id.sh [port]

set -uo pipefail

SCRIPTDIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPTDIR/lib.sh"

PORT=$(resolve_port "${1:-}")
TIMEOUT=20

FIFO=$(mktemp -u)
mkfifo "$FIFO"

echo "Waiting up to ${TIMEOUT}s for a card..." >&2

timeout "$TIMEOUT" script -q /dev/null proxmark3 "$PORT" -c "lf em 410x reader -@" >"$FIFO" 2>/dev/null &
WRAPPERPID=$!
disown "$WRAPPERPID" 2>/dev/null

ID=""
while IFS= read -r line; do
    # running under `script` makes pm3 think it has a real terminal and emit ANSI
    # color codes inline (e.g. "ID \x1b[32m0000001450\x1b[0m"), which breaks a
    # plain match -- strip them before comparing.
    clean_line=$(printf '%s' "$line" | sed -E $'s/\x1b\\[[0-9;]*m//g')
    if [[ "$clean_line" =~ EM\ 410x\ ID\ ([0-9A-F]+) ]]; then
        ID="${BASH_REMATCH[1]}"
        break
    fi
done <"$FIFO"

# `script` starts its own session on macOS, so the proxmark3 grandchild isn't
# in $WRAPPERPID's process group and a group kill won't reach it -- it has to
# be found and killed directly, or it leaks and holds the serial port open.
pkill -9 -f "proxmark3 $PORT -c lf em 410x reader -@" 2>/dev/null
kill "$WRAPPERPID" 2>/dev/null
wait "$WRAPPERPID" 2>/dev/null
rm -f "$FIFO"

if [ -z "$ID" ]; then
    echo "Timed out waiting for a card." >&2
    exit 1
fi

printf '\a'
echo "$ID"
