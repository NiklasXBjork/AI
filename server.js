import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");
const port = Number(process.env.PORT || 3000);
const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".mp4": "video/mp4", ".ico": "image/x-icon"
};

function send(res, status, data, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
  res.end(typeof data === "string" ? data : JSON.stringify(data));
}

async function body(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) throw new Error("Request too large");
  }
  return JSON.parse(raw || "{}");
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { ok: true, aiConfigured: Boolean(process.env.OPENAI_API_KEY) });
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    try {
      if (!process.env.OPENAI_API_KEY) {
        return send(res, 503, { error: "AI är inte konfigurerad ännu. Lägg till OPENAI_API_KEY i serverns .env-fil." });
      }
      const payload = await body(req);
      const messages = Array.isArray(payload.messages) ? payload.messages.slice(-16) : [];
      const stage = Math.min(4, Math.max(1, Number(payload.stage) || 1));
      if (!messages.length || !messages.every(m =>
        ["user", "assistant"].includes(m.role) && typeof m.content === "string" && m.content.length < 4000
      )) return send(res, 400, { error: "Ogiltig konversationshistorik." });

      const instructions = `Du är en varm, realistisk samtalspartner i en svensk samtalsövning.
Svara alltid på naturlig svenska, kort och mänskligt (oftast 1–3 meningar).
Var nyfiken, lyhörd och respektfull. Ställ högst en följdfråga åt gången.
Du är en fiktiv AI-karaktär, inte en verklig person. Påstå aldrig att du är människa.
Samtalet har fyra steg. Nuvarande steg: ${stage} av 4.
Steg 1: skapa trygg kontakt och lär känna användaren.
Steg 2: utforska intressen, vardag och värderingar.
Steg 3: fördjupa samtalet med empati och öppna frågor.
Steg 4: sammanfatta något positivt och avrunda naturligt.
Låt samtalet utvecklas organiskt; nämn inte stegnumret om det inte behövs.`;

      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-6.2-sol",
          instructions,
          input: messages.map(m => ({ role: m.role, content: m.content })),
          max_output_tokens: 180
        })
      });
      const result = await response.json();
      if (!response.ok) {
        console.error("OpenAI API error:", result);
        return send(res, response.status, { error: result.error?.message || "AI-tjänsten kunde inte svara." });
      }
      return send(res, 200, { reply: result.output_text || "Jag lyssnar gärna. Berätta lite mer." });
    } catch (error) {
      console.error(error);
      return send(res, 500, { error: "Något gick fel på servern." });
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, { error: "Method not allowed" });
  }

  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  const file = path.resolve(publicDir, "." + pathname);
  if (!file.startsWith(publicDir + path.sep)) return send(res, 403, "Forbidden", "text/plain");
  try {
    const info = await stat(file);
    if (!info.isFile()) throw new Error("Not a file");
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream", "X-Content-Type-Options": "nosniff" });
    return res.end(content);
  } catch {
    return send(res, 404, "Not found", "text/plain; charset=utf-8");
  }
});

server.listen(port, () => console.log(`Samtal is running on http://localhost:${port}`));
