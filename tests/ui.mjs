import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { create, modules } from "../apps/shared.ts";
const port = 5500 + Math.floor(Math.random() * 400);
const proc = spawn(
  process.execPath,
  ["--import", "tsx", "apps/api/server.ts", "--showcase"],
  {
    env: {
      ...process.env,
      PORT: String(port),
      DATABASE_URL: "postgres://invalid.invalid/sentinel",
      DEMO_PASSWORD: "HarborDemo!26",
    },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  await Promise.race([
    new Promise((resolve) => {
      let output = "";
      proc.stdout.on("data", (chunk) => {
        output += chunk.toString();
        if (output.includes("Reddy’s CareSuite ready")) resolve();
      });
    }),
    once(proc, "exit").then(() => {
      throw Error("Server stopped");
    }),
  ]);
  browser = await chromium.launch({
    channel: "msedge",
    headless: true,
    timeout: 20000,
  });
  const p = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 0.75,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(6000);
  const btn = (text, el = p) =>
    el.getByRole("button", { name: text, exact: true }).first();
  const nav = async (text) => {
    if (await p.locator(".mobile").isVisible())
      await p.locator(".mobile").click();
    await btn(text, p.locator("aside")).click();
  };
  const shot = async (name) => {
    await p.waitForTimeout(800);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  mkdirSync("test-results", { recursive: true });
  await p.goto("http://127.0.0.1:" + port);
  await shot("login");
  await p.locator("[name=password]").fill("HarborDemo!26");
  await btn("Sign in →").click();
  await p.getByText("Hospital overview").waitFor();
  await p.getByText("500", { exact: true }).waitFor();
  await shot("overview");
  await p.locator(".trend select").selectOption("14");
  await btn("Bed board ↗").click();
  await nav("Dashboard");
  for (let i = 0; i < 4; i++) {
    await p.locator(".cards button").nth(i).click();
    await nav("Dashboard");
  }
  const opened = new Set();
  for (const page of modules) {
    await nav(page);
    await p.locator("h1").getByText(page, { exact: true }).waitFor();
    for (const a of create[page] || []) {
      await btn(a).click();
      await p.getByRole("dialog", { name: a }).waitFor();
      opened.add(a);
      await btn("Close").click();
    }
    if (await p.locator("tbody").count()) {
      await btn("View").click();
      await btn("Print record").waitFor();
      await p.keyboard.press("Escape");
      const names = await p.locator("tbody button").allTextContents();
      for (const name of new Set(names)) {
        if (name === "View" || opened.has(name)) continue;
        await btn(name).click();
        await p.getByRole("dialog", { name }).waitFor();
        opened.add(name);
        await btn("Close").click();
      }
    }
    if (page === "Patients") {
      await btn("Next").click();
      await btn("Previous").click();
      await p.locator("#search").fill("BAY-10000");
      assert.equal(await p.locator("tbody tr").count(), 1);
    }
    if (page === "Reports") {
      await p.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
      assert.equal(await p.locator("tbody tr").count(), 500);
      await p.evaluate(() => window.dispatchEvent(new Event("afterprint")));
      const download = p.waitForEvent("download");
      await btn("Excel").click();
      assert((await download).suggestedFilename().endsWith(".xlsx"));
    }
  }
  console.log("Opened", opened.size, "unique actions", [...opened].join(", "));
  await nav("Dashboard");
  await p.locator("header select").selectOption("North");
  await p.getByText(/new patients · North/).waitFor();
  await p
    .locator("header button")
    .filter({ has: p.locator("svg.lucide-bell") })
    .click();
  await p.getByText("Alerts", { exact: true }).waitFor();
  await btn("Demo").click();
  await btn("Change password").click();
  await btn("Close").click();
  await btn("Enable MFA").click();
  await btn("Close").click();
  for (const width of [768, 375]) {
    await p.setViewportSize({ width, height: 900 });
    await nav("Dashboard");
    await shot("dashboard" + width);
    for (const m of ["Dashboard", ...modules]) {
      await nav(m);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        m + " overflow at " + width,
      );
    }
  }
  await btn("Sign out").click();
  await btn("Sign in →").waitFor();
  assert.deepEqual(errors, []);
  const stopped = once(proc, "exit");
  const cli = spawn(process.execPath, ["--import", "tsx", "apps/api/stop.ts"], {
    env: { ...process.env, PORT: String(port) },
  });
  assert.equal((await once(cli, "exit"))[0], 0);
  assert.equal((await stopped)[0], 0);
  console.log("PASS temporary instance shutdown");
  console.log(
    "PASS all module navigation, filters, export, branch switch, account, dialogs and phone/tablet widths",
  );
} finally {
  await browser?.close();
  proc.kill();
}

