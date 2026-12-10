// The two ends of the bridge between an isolated Chromium (support/chromium-isolated.sh) and this machine's loopback.
//   outside <socket>        a SOCKS5 server on a unix socket, in this machine's network; it connects only to the
//                           loopback (localhost, 127.0.0.1, ::1), so the browser still reaches nothing else
//   inside <socket> <port>  in the browser's own network namespace: 127.0.0.1:<port> piped to that socket
// A unix socket is a file, so it crosses from one network namespace to the other.
import net from "node:net";

const [mode, socket, port] = process.argv.slice(2);
const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1"]);
// SOCKS5 replies: succeeded, not allowed by the rule set, connection refused
const reply = (code) => Buffer.from([5, code, 0, 1, 0, 0, 0, 0, 0, 0]);

const join = (a, b) => {
  a.on("error", () => b.destroy());
  b.on("error", () => a.destroy());
  a.pipe(b).pipe(a);
};

if (mode === "inside") {
  net
    .createServer((client) => join(client, net.connect(socket)))
    .listen(Number(port), "127.0.0.1");
} else if (mode === "outside") {
  net
    .createServer((client) => {
      client.on("error", () => {});
      client.once("data", (hello) => {
        if (hello[0] !== 5) return client.destroy();
        client.write(Buffer.from([5, 0])); // version 5, no authentication
        client.once("data", (request) => {
          // request: version, command (1 = connect), reserved, address type, address, port
          let host;
          let at;
          if (request[3] === 1) {
            host = [...request.subarray(4, 8)].join(".");
            at = 8;
          } else if (request[3] === 3) {
            host = request.subarray(5, 5 + request[4]).toString();
            at = 5 + request[4];
          } else if (request[3] === 4) {
            const v6 = request.subarray(4, 20);
            host = v6.every((b, i) => b === (i === 15 ? 1 : 0)) ? "::1" : "";
            at = 20;
          }
          if (request[1] !== 1 || !LOOPBACK.has(host))
            return client.end(reply(2));
          const upstream = net.connect(
            request.readUInt16BE(at),
            host === "localhost" ? "127.0.0.1" : host
          );
          upstream.once("connect", () => {
            client.write(reply(0));
            join(client, upstream);
          });
          upstream.once("error", () => client.end(reply(5)));
        });
      });
    })
    .listen(socket);
} else {
  console.error(
    "usage: net-relay.mjs outside <socket> | inside <socket> <port>"
  );
  process.exit(64);
}
