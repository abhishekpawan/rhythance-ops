#!/bin/bash
# Starts Chromium in its own network namespace, which holds only its own loopback, so a change to this machine's
# network never reaches it. On a CI machine that runs several jobs side by side, every Docker container another job
# starts or stops is such a change, and Chromium would drop every request in flight with net::ERR_NETWORK_CHANGED, even
# those to localhost. The browser reaches this machine's loopback (the client, the server, the local Supabase) through
# support/net-relay.mjs: SOCKS5 on 127.0.0.1:1080 inside, a unix socket across. Used when E2E_ISOLATE_NET=1
# (playwright.config.ts), which the self-hosted runners set; Playwright passes the real browser in CHROMIUM_REAL.
# Needs unprivileged user namespaces (`unshare -rn` must work for this user).
set -u
here=$(cd "$(dirname "$0")" && pwd)
dir=$(mktemp -d)
socket="$dir/relay.sock"
# the relays get none of the browser's pipes (Playwright waits for those to close before it counts the browser gone)
node "$here/net-relay.mjs" outside "$socket" </dev/null >/dev/null 2>&1 3>&- 4>&- &
outside=$!
while [ ! -S "$socket" ]; do sleep 0.05; done

# root only inside its own user namespace, which it needs to bring its loopback up; the browser runs without sandbox
# there, as Playwright starts it anyway (--no-sandbox)
unshare --user --map-root-user --net -- bash -c '
  ip link set lo up
  node "$1/net-relay.mjs" inside "$2" 1080 </dev/null >/dev/null 2>&1 3>&- 4>&- &
  relay=$!
  until (echo > /dev/tcp/127.0.0.1/1080) 2>/dev/null; do sleep 0.05; done
  shift 2
  "$@" --proxy-server=socks5://127.0.0.1:1080 --proxy-bypass-list="<-loopback>"
  status=$?
  kill "$relay" 2>/dev/null
  exit $status
' bash "$here" "$socket" "$CHROMIUM_REAL" "$@"
status=$?
kill "$outside" 2>/dev/null
rm -rf "$dir"
exit $status
