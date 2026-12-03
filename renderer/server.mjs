// POST /render {path, kind: "pdf"|"png", width, height, scale} -> file bytes.
// Only /chop/* paths on APP_ORIGIN are rendered; requests carry a key derived from AUTH_SECRET.
import http from "node:http";
import { createHash } from "node:crypto";
import { chromium } from "playwright";

const APP = (process.env.APP_ORIGIN || "http://xizmatdamiz24:3000").replace(/\/$/, "");
const SECRET = process.env.AUTH_SECRET ? createHash("sha256").update("renderer:" + process.env.AUTH_SECRET).digest("hex") : "";
let browser = null;
let queue = Promise.resolve();

async function getBrowser() {
  if (!browser || !browser.isConnected()) browser = await chromium.launch({ args: ["--no-sandbox", "--font-render-hinting=none"] });
  return browser;
}

async function render({ path, kind, width = 900, height = 1200, scale = 1 }) {
  if (typeof path !== "string" || !path.startsWith("/chop/")) throw new Error("bad path");
  const b = await getBrowser();
  const ctx = await b.newContext({ viewport: { width: Math.round(width), height: Math.round(height) }, deviceScaleFactor: kind === "png" ? Math.min(Math.max(scale, 0.5), 4) : 1 });
  try {
    const page = await ctx.newPage();
    const res = await page.goto(APP + path, { waitUntil: "networkidle", timeout: 30000 });
    if (!res || !res.ok()) throw new Error("page " + (res ? res.status() : "no response"));
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.waitForTimeout(150);
    if (kind === "pdf") return await page.pdf({ preferCSSPageSize: true, printBackground: true });
    return await page.locator("#card").screenshot({ type: "png", omitBackground: false });
  } finally {
    await ctx.close();
  }
}

http
  .createServer((req, res) => {
    if (req.method === "GET" && req.url === "/health") return res.end("ok");
    if (req.method !== "POST" || req.url !== "/render" || (SECRET && req.headers["x-render-secret"] !== SECRET)) {
      res.statusCode = 403;
      return res.end("forbidden");
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const job = queue.then(async () => {
        const t = Date.now();
        try {
          const opts = JSON.parse(body);
          const buf = await render(opts);
          res.setHeader("content-type", opts.kind === "pdf" ? "application/pdf" : "image/png");
          res.end(buf);
          console.log("render", opts.kind, opts.path.split("?")[0], Date.now() - t, "ms", buf.length, "bytes");
        } catch (e) {
          console.error("render failed", e.message);
          res.statusCode = 500;
          res.end("render failed");
        }
      });
      queue = job.catch(() => {});
    });
  })
  .listen(3100, () => console.log("renderer on :3100 ->", APP));
