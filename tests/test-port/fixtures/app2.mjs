// A small Dutch insurance-claim web app (second style, see workspace-style2.mjs): login, a claim form with a table of
// damage lines and a running total, a confirmation page and an overview. Elements carry no id attributes: they are
// found by name, class and text only, as the style-2 Tosca modules identify them.
import { createServer } from "node:http";

const page = (title, body) => `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;
const USERS = { tester: "geheim-123", acceptant: "geheim-123" };

export function startApp2({ port = 0 } = {}) {
  const inloggen = page("Inloggen", `
    <h1>Inloggen</h1>
    <label>Gebruiker <input name="Gebruikersnaam"></label>
    <label>Wachtwoord <input name="Wachtwoord" type="password"></label>
    <button onclick="aanmelden()">Aanmelden</button>
    <p class="fout" hidden></p>
    <script>
      const USERS = ${JSON.stringify(USERS)};
      function aanmelden(){
        const u = document.querySelector('[name=Gebruikersnaam]').value, p = document.querySelector('[name=Wachtwoord]').value;
        if (USERS[u] && USERS[u] === p) { sessionStorage.setItem('gebruiker', u); location.href = '/claim.html'; }
        else { const f = document.querySelector('.fout'); f.textContent = 'Onbekende gebruiker of wachtwoord'; f.hidden = false; }
      }
    </script>`);
  const claim = page("Schademelding", `
    <p class="welkom"></p>
    <h1>Schademelding</h1>
    <label>Polis <input name="Polisnummer"></label>
    <label>Soort <select name="Soort schade"><option>Waterschade</option><option>Inbraak</option><option>Glasschade</option></select></label>
    <fieldset><legend>Schaderegel</legend>
      <label>Omschrijving <input name="Omschrijving"></label>
      <label>Bedrag <input name="Bedrag (€)"></label>
      <button onclick="regel()">Regel toevoegen</button>
    </fieldset>
    <table class="regels"><thead><tr><th>Omschrijving</th><th>Bedrag</th></tr></thead><tbody></tbody></table>
    <p>Totaal: <span class="totaal">0.00</span></p>
    <label>Opmerking <input name="remark_text" value="Geen opmerking"></label>
    <button onclick="indienen()">Claim indienen</button>
    <p class="foutmelding" hidden></p>
    <script>
      const u = sessionStorage.getItem('gebruiker');
      if (!u) location.href = '/inloggen.html';
      document.querySelector('.welkom').textContent = 'Welkom, ' + u;
      const regels = [];
      function regel(){
        const o = document.querySelector('[name=Omschrijving]'), b = document.querySelector('[name="Bedrag (€)"]');
        const bedrag = Number(String(b.value).replace(',', '.'));
        if (!o.value || !(bedrag > 0)) { const f = document.querySelector('.foutmelding'); f.textContent = 'Regel onvolledig'; f.hidden = false; return; }
        regels.push({ omschrijving: o.value, bedrag });
        const tr = document.createElement('tr');
        tr.innerHTML = '<td class="omschrijving"></td><td class="bedrag"></td>';
        tr.children[0].textContent = o.value; tr.children[1].textContent = bedrag.toFixed(2);
        document.querySelector('.regels tbody').appendChild(tr);
        document.querySelector('.totaal').textContent = regels.reduce((s, r) => s + r.bedrag, 0).toFixed(2);
        o.value = ''; b.value = '';
      }
      function indienen(){
        const polis = document.querySelector('[name=Polisnummer]').value;
        if (!polis || !regels.length) { const f = document.querySelector('.foutmelding'); f.textContent = 'Polis en minstens een regel zijn verplicht'; f.hidden = false; return; }
        const totaal = regels.reduce((s, r) => s + r.bedrag, 0);
        const status = totaal <= 1000 ? 'Goedgekeurd' : totaal <= 5000 ? 'In behandeling' : 'Afgewezen';
        const nr = 'SCH-' + Math.floor(10000 + Math.random() * 89999);
        sessionStorage.setItem('claim', JSON.stringify({ nr, status, totaal: totaal.toFixed(2), soort: document.querySelector('[name="Soort schade"]').value, opmerking: document.querySelector('[name=remark_text]').value }));
        setTimeout(() => { location.href = '/bevestiging.html'; }, 250);
      }
    </script>`);
  const bevestiging = page("Bevestiging", `
    <h1>Bevestiging</h1>
    <p>Claim <span class="claimnummer"></span>: <span class="claimstatus"></span></p>
    <p>Totaal <span class="claimtotaal"></span> · <span class="opmerking"></span></p>
    <p class="bericht"></p>
    <a href="/overzicht.html">Naar overzicht</a>
    <script>
      const c = JSON.parse(sessionStorage.getItem('claim') || 'null');
      if (c) setTimeout(() => {
        document.querySelector('.claimnummer').textContent = c.nr;
        document.querySelector('.claimstatus').textContent = c.status;
        document.querySelector('.claimtotaal').textContent = c.totaal;
        document.querySelector('.opmerking').textContent = c.opmerking;
        document.querySelector('.bericht').textContent = 'Uw claim ' + c.nr + ' is ontvangen';
      }, 200);
    </script>`);
  const overzicht = page("Overzicht", `
    <h1>Overzicht</h1>
    <p>Laatste claim: <span class="laatste-claim"></span></p>
    <script>const c = JSON.parse(sessionStorage.getItem('claim') || 'null'); document.querySelector('.laatste-claim').textContent = c ? c.nr : '-';</script>`);
  const pages = { "/inloggen.html": inloggen, "/claim.html": claim, "/bevestiging.html": bevestiging, "/overzicht.html": overzicht };
  const server = createServer((req, res) => {
    const html = pages[new URL(req.url, "http://x").pathname];
    if (!html) { res.writeHead(404).end("niet gevonden"); return; }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
  });
  return new Promise((r) => server.listen(port, "127.0.0.1", () => r({ server, url: `http://127.0.0.1:${server.address().port}` })));
}
