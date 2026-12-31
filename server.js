const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = "127.0.0.1";
const PORT = 8080;
const HTML_FILE = path.join(__dirname, "Lotac.html");
const LOG_FILE = path.join(__dirname, "location-log.txt");

function appendLog(message) {
  fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${message}\n`, "utf8");
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" && (req.url === "/" || req.url === "/Lotac.html")) {
    if (!fs.existsSync(HTML_FILE)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Lotac.html is missing. Keep it beside server.js.");
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return fs.createReadStream(HTML_FILE).pipe(res);
  }

  if (req.method === "POST" && req.url === "/api/location") {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 10000) {
        res.writeHead(413, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Payload too large" }));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        const latitude = Number(data.latitude);
        const longitude = Number(data.longitude);
        const accuracy = data.accuracy == null ? null : Number(data.accuracy);
        const speed = data.speed == null ? null : Number(data.speed);
        if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
            !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
          throw new Error("Invalid GPS coordinates");
        }
        const record = `GPS LOCATION\nLatitude: ${latitude}\nLongitude: ${longitude}\nAccuracy: ${Number.isFinite(accuracy) ? accuracy : "N/A"}\nSpeed: ${Number.isFinite(speed) ? speed : "N/A"}\n-----------------------------`;
        appendLog(record);
        console.log(record);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (error) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: error.message }));
      }
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

server.listen(PORT, HOST, () => {
  console.log(`LOTAC running: http://localhost:${PORT}/Lotac.html`);
  console.log(`Log file: ${LOG_FILE}`);
  appendLog("LOTAC SERVER STARTED");
});

process.on("SIGINT", () => {
  appendLog("LOTAC SERVER STOPPED");
  process.exit(0);
});
