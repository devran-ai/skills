// A local stand-in for the parts of Pega the Pega layer's sign-in touches: the ping, the classic login form
// ("User name", "Password", "Log in"), and a portal whose header names the operator ("Account - <label>").
// One active session per account, as one Pega requestor per operator: a second login of the same account ends the
// first session, so two workers that share an account fail. Every login is logged with its time.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

export function startFakePega({ accounts }) {
  const sessions = new Map(); // sid -> user
  const active = new Map(); // user -> sid
  const log = [];
  const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><title>Pega</title></head><body>${body}</body></html>`;
  const cookieSid = (req) => /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie ?? "")?.[1];
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const sid = cookieSid(req);
    const user = sid ? sessions.get(sid) : undefined;
    const valid = user !== undefined && active.get(user) === sid;
    if (url.pathname === "/prweb/PRRestService/monitor/pingservice/ping") { res.writeHead(200, { "content-type": "application/json" }).end('{"state":"healthy"}'); return; }
    if (url.pathname === "/prweb/login" && req.method === "POST") {
      let body = "";
      req.on("data", (d) => (body += d));
      req.on("end", () => {
        const { u, p } = JSON.parse(body || "{}");
        const acc = accounts.find((a) => a.user === u && a.password === p);
        if (!acc) { log.push({ event: "rejected", user: u, t: Date.now() }); res.writeHead(401).end("no"); return; }
        const id = randomUUID();
        sessions.set(id, u);
        if (active.has(u)) log.push({ event: "session-ended", user: u, t: Date.now() });
        active.set(u, id);
        log.push({ event: "login", user: u, t: Date.now() });
        res.writeHead(200, { "set-cookie": `sid=${id}; Path=/; HttpOnly` }).end("ok");
      });
      return;
    }
    if (url.pathname === "/prweb/" || url.pathname === "/prweb") {
      if (valid) { res.writeHead(200, { "content-type": "text/html" }).end(page(`<p>Signed in</p>`)); return; }
      res.writeHead(200, { "content-type": "text/html" }).end(page(`
        <label for="u">User name</label><input id="u">
        <label for="p">Password</label><input id="p" type="password">
        <button onclick="go()">Log in</button>
        <script>async function go(){ const r = await fetch('/prweb/login', { method: 'POST', body: JSON.stringify({ u: document.getElementById('u').value, p: document.getElementById('p').value }) }); if (r.ok) location.reload(); else alert('Login failed'); }</script>`));
      return;
    }
    if (url.pathname.startsWith("/prweb/app/")) {
      if (!valid) { log.push({ event: "portal-denied", user, t: Date.now() }); res.writeHead(200, { "content-type": "text/html" }).end(page(`<p>Session ended</p>`)); return; }
      const acc = accounts.find((a) => a.user === user);
      log.push({ event: "portal", user, t: Date.now() });
      res.writeHead(200, { "content-type": "text/html" }).end(page(`<nav><a data-testid="app-nav-pyHome" href="#">Home</a></nav><button aria-label="Account - ${acc.label}">${acc.label.slice(0, 1)}</button>`));
      return;
    }
    res.writeHead(404).end();
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r({ server, url: `http://127.0.0.1:${server.address().port}`, log })));
}
