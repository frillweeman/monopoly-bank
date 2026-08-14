#!/usr/bin/env bash
# Shared helpers for the mifare read/write/clone scripts.

resolve_port() {
    local port="$1"
    if [ -z "$port" ]; then
        port=$(pm3 --list 2>/dev/null | awk -F': ' '/usbmodem|ttyACM|COM/{print $2; exit}')
    fi
    if [ -z "$port" ]; then
        echo "Could not auto-detect a Proxmark3 port. Pass it explicitly as the last argument." >&2
        exit 1
    fi
    echo "$port"
}

pm3cmd() {
    local port="$1"
    local cmd="$2"
    pm3 -p "$port" -c "$cmd"
}

require_property_and_name() {
    local property="$1"
    local name="$2"
    if [ -z "$property" ] || [ -z "$name" ]; then
        echo "Usage: $0 <property> <name> [port]" >&2
        echo "  <property> groups keys/cards by site (e.g. motel), used for the shared key dictionary." >&2
        echo "  <name>     is a directory under <property>/ for this specific card's dump files." >&2
        exit 1
    fi
}

# Extract unique 6-byte keys (as 12 hex chars) from a pm3 key.bin file
# (16x Key A blocks followed by 16x Key B blocks, 6 bytes each).
extract_keys_from_keyfile() {
    local keyfile="$1"
    xxd -p -c 6 "$keyfile" | tr 'a-f' 'A-F' | sort -u
}

# Merge keys found in a card's key.bin into the property's shared dictionary file.
merge_into_dict() {
    local dictfile="$1"
    local keyfile="$2"
    touch "$dictfile"
    cat "$dictfile" <(extract_keys_from_keyfile "$keyfile") | sort -u -o "$dictfile"
}

# pm3 ignores the shell's cwd and always writes dump/key files to the path configured
# in ~/.proxmark3/preferences.json (file.default.dumppath / savepath). Resolve that so
# we can move the resulting files into the right place afterward.
pm3_output_dir() {
    local prefs="$HOME/.proxmark3/preferences.json"
    local path=""
    if [ -f "$prefs" ]; then
        path=$(grep -o '"file\.default\.dumppath"[[:space:]]*:[[:space:]]*"[^"]*"' "$prefs" | sed -E 's/.*: *"([^"]*)"/\1/')
    fi
    echo "${path:-$HOME}"
}

# Move the hf-mf-<uid>-{dump.bin,key.bin,dump.json} files pm3 just wrote into destdir.
collect_pm3_output() {
    local uid="$1"
    local destdir="$2"
    local srcdir
    srcdir=$(pm3_output_dir)
    local suffix
    for suffix in dump.bin key.bin dump.json; do
        local f="$srcdir/hf-mf-${uid}-${suffix}"
        [ -f "$f" ] && mv "$f" "$destdir/"
    done
}
