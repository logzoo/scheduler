const { KV_REST_API_URL, KV_REST_API_TOKEN } = process.env;

async function kvGet(key) {
  const res = await fetch(`${KV_REST_API_URL}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${KV_REST_API_TOKEN}` },
  });
  if (!res.ok) throw new Error(`KV get failed: ${res.status}`);
  const json = await res.json();
  return json.result ?? "";
}

async function kvSet(key, value) {
  const res = await fetch(`${KV_REST_API_URL}/set/${encodeURIComponent(key)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_REST_API_TOKEN}`,
      "Content-Type": "text/plain",
    },
    body: value ?? "",
  });
  if (!res.ok) throw new Error(`KV set failed: ${res.status}`);
}

export default async function handler(req, res) {
  const method = req.method || "GET";

  if (!KV_REST_API_URL || !KV_REST_API_TOKEN) {
    return res.status(500).json({ error: "KV env vars missing" });
  }

  const body =
    typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const account = method === "GET" ? req.query.account : body.account;
  if (!account) return res.status(400).json({ error: "account is required" });
  const key = `note:${account}`;

  try {
    if (method === "GET") {
      const text = await kvGet(key);
      return res.status(200).json({ text });
    }

    if (method === "POST") {
      await kvSet(key, body.text || "");
      return res.status(200).json({ saved: true });
    }

    res.setHeader("Allow", "GET,POST");
    return res.status(405).end();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server error" });
  }
}
