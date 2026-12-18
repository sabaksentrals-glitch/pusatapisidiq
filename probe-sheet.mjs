import { chromium } from "playwright";
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto("http://127.0.0.1:8080/", { waitUntil: "networkidle" });
const result = await page.evaluate(async () => {
  const main = document.querySelector("main");
  const before = main ? getComputedStyle(main).overflow : "no-main";
  // Build logged-in structure
  document.body.innerHTML = "";
  const root = document.createElement("main");
  root.className = "min-h-screen max-w-full overflow-x-clip";
  root.innerHTML = `
    <div class="min-h-screen max-w-full bg-bg">
      <div class="mx-auto w-full min-w-0 max-w-5xl px-4 pt-4 pb-[calc(64px+5.5rem+env(safe-area-inset-bottom))]">
        <header class="sticky top-0 z-10 -mx-4 mb-4 flex items-end justify-between gap-3 bg-bg px-4 py-3">
          <h1>API Center Sidiq</h1>
        </header>
        <section>
          <div class="flex min-h-11 items-center gap-2">
            <button type="button" class="flex min-h-11 min-w-0 flex-1 items-center gap-2 bg-transparent text-left">▾ Pengiklan Popunder</button>
            <button type="button" id="add" class="tap shrink-0 border border-line bg-white px-3">+ Tambah</button>
            <button type="button" class="icon-btn border border-line bg-white">⋯</button>
          </div>
        </section>
        <button type="button" id="fab" class="tap fixed right-4 z-20 bg-accent text-white shadow-sm bottom-[calc(64px+12px+env(safe-area-inset-bottom))]">+ Tambah koneksi</button>
      </div>
      <nav class="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white" style="height:64px"></nav>
    </div>`;
  document.body.appendChild(root);
  const add = document.getElementById("add");
  const fab = document.getElementById("fab");
  const box = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      w: Math.round(r.width), h: Math.round(r.height),
      x: Math.round(r.x), y: Math.round(r.y),
      display: cs.display, pe: cs.pointerEvents, z: cs.zIndex,
      hit: top === el || el.contains(top),
      hitTag: top ? (top.id || top.className || top.tagName) : null,
    };
  };
  const mainCs = getComputedStyle(root);
  // mount sheet the same way the app does, inside the content wrapper
  const wrap = root.querySelector(".mx-auto");
  const sheet = document.createElement("div");
  sheet.id = "sheet";
  sheet.className = "fixed inset-0 z-40 flex items-end justify-center bg-black/30";
  sheet.innerHTML = `<form class="flex h-dvh w-full flex-col bg-white"><h2>Tambah koneksi</h2></form>`;
  wrap.appendChild(sheet);
  const sheetBox = sheet.getBoundingClientRect();
  const form = sheet.querySelector("form");
  const vv = window.visualViewport;
  form.style.height = `${vv.height}px`;
  form.style.marginTop = `${vv.offsetTop}px`;
  const after = {
    sheet: { w: sheetBox.width, h: sheetBox.height, top: sheetBox.top, vis: getComputedStyle(sheet).visibility, z: getComputedStyle(sheet).zIndex },
    form: form.getBoundingClientRect(),
    vv: { h: vv.height, top: vv.offsetTop, scale: vv.scale },
    mainOverflow: { x: mainCs.overflowX, y: mainCs.overflowY, before },
    add: box(add),
    fab: box(fab),
  };
  return after;
});
console.log(JSON.stringify({ result, errors }, null, 2));
await page.screenshot({ path: "/tmp/probe-sheet.png" });
await browser.close();
