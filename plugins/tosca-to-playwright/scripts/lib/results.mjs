// Read the latest Tosca ExecutionList results (ActualLog) through the MCP read tools, for a verdict comparison.
// Reads only verdict-level fields: Result, names, times, session id, and the name of the first failed step.
// Step values are never read (logs can hold values).
const KEEP = /^(Name|Result|ExecutionSessionId|ExecutionSessionID|StartTime|EndTime|Duration|AggregatedResult|TestCaseName)$/i;

function list(payload) {
  const l = Array.isArray(payload) ? payload : payload?.result ?? payload?.objects ?? [];
  return l.map((it) => (it?.object ? { ...it.object, children: it.children ?? [], nextOffset: it.nextOffset } : it));
}

async function children(client, id) {
  let offset = 0, out = [];
  do {
    const r = list(await client.call("get_object_info", { identifiers: [id], include_parent_and_children: true, limit: 200, offset }))[0];
    if (!r) break;
    out = out.concat(r.children || []);
    offset = r.nextOffset ?? null;
  } while (offset != null);
  return out;
}

async function attrs(client, ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 5) {
    const r = await client.call("get_attributes", { identifiers: ids.slice(i, i + 5) });
    for (const o of r?.objects ?? []) out[o.surrogateId] = Object.fromEntries((o.attributes || []).filter((a) => KEEP.test(a.name)).map((a) => [a.name, a.value]));
  }
  return out;
}

// First failed step name, depth-first, at most `depth` levels below the TestCase log.
async function firstFailed(client, id, depth) {
  if (depth <= 0) return null;
  const kids = await children(client, id);
  const a = await attrs(client, kids.map((k) => k.surrogateId));
  for (const k of kids) {
    const res = String(a[k.surrogateId]?.Result ?? "");
    if (/fail|error/i.test(res)) {
      const deeper = await firstFailed(client, k.surrogateId, depth - 1);
      return deeper ? `${k.name} > ${deeper}` : k.name;
    }
  }
  return null;
}

export async function readResults({ client, listIds }) {
  await client.connect();
  const out = [];
  for (const listId of listIds) {
    const self = list(await client.call("get_object_info", { identifiers: [listId] }))[0];
    const listName = self?.name ?? String(listId).split("/").pop();
    const kids = await children(client, listId);
    const actual = kids.find((k) => /ExecutionLog/i.test(k.type || "") && /actual/i.test(k.name || "")) ?? kids.find((k) => /ExecutionLog/i.test(k.type || ""));
    if (!actual) { out.push({ listId, listName, error: "no ActualLog" }); continue; }
    const logs = [];
    const walk = async (id) => {
      for (const c of await children(client, id)) {
        if (/TestCaseLog/i.test(c.type || "")) logs.push(c);
        else if (/Log|Folder/i.test(c.type || "")) await walk(c.surrogateId);
      }
    };
    await walk(actual.surrogateId);
    const a = await attrs(client, logs.map((l) => l.surrogateId));
    const rows = [];
    for (const l of logs) {
      const r = { name: l.name, path: l.nodePath, ...a[l.surrogateId] };
      if (/fail|error/i.test(String(r.Result ?? ""))) r.firstFailedStep = await firstFailed(client, l.surrogateId, 4);
      rows.push(r);
    }
    out.push({ listId, listName, actualLog: actual.surrogateId, rows });
  }
  return { readAt: new Date().toISOString(), lists: out, calls: client.calls };
}
