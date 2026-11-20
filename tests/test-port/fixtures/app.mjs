// A tiny loan web app used as the system under test. fault=true changes the approval wording,
// so a correctly migrated test must fail against it.
import { createServer } from "node:http";

const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;

export function startApp({ port = 0, fault = false } = {}) {
  const login = page("Login", `
    <h1>Sign in</h1>
    <label for="user">User</label><input id="user">
    <label for="pass">Password</label><input id="pass" type="password">
    <button onclick="go()">Log in</button><p id="err"></p>
    <script>function go(){ if (document.getElementById('user').value==='demo' && document.getElementById('pass').value==='s3cret-demo') { location.href='/apply.html'; } else { document.getElementById('err').textContent='Wrong credentials'; } }</script>`);
  const apply = page("Apply", `
    <p id="welcome">Welcome, demo</p>
    <input data-testid="amount" aria-label="Amount">
    <select id="term"><option>12 months</option><option>24 months</option></select>
    <input id="age" aria-label="Age">
    <button onclick="submitApplication()">Apply</button>
    <div id="result" hidden>
      <p>Status: <span data-testid="status"></span></p>
      <p>Reference <span id="ref"></span> (again: <span id="echo"></span>)</p>
      <p id="msg"></p>
      <p id="hint" hidden>Tip</p>
    </div>
    <script>
      function submitApplication(){
        const age = Number(document.getElementById('age').value);
        const amount = Number(document.querySelector('[data-testid=amount]').value);
        setTimeout(() => {
          const ok = age >= 18 && amount <= 5000;
          const ref = 'R-' + Math.floor(10000 + Math.random()*89999);
          document.querySelector('[data-testid=status]').textContent = ok ? ${fault ? "'Aproved'" : "'Approved'"} : 'Rejected';
          document.getElementById('ref').textContent = ref;
          document.getElementById('echo').textContent = ref;
          document.getElementById('msg').textContent = ok ? 'Your loan of ' + amount + ' is approved' : 'Your loan of ' + amount + ' is rejected';
          document.getElementById('result').hidden = false;
        }, 300);
      }
    </script>`);
  const server = createServer((req, res) => {
    const html = req.url.startsWith("/login.html") ? login : req.url.startsWith("/apply.html") ? apply : null;
    if (!html) { res.writeHead(404).end("not found"); return; }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
  });
  return new Promise((r) => server.listen(port, "127.0.0.1", () => r({ server, url: `http://127.0.0.1:${server.address().port}` })));
}
