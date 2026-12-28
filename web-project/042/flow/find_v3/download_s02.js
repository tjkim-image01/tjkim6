await openTab("https://flow.google.com/project/f1c2244e-25ab-48ec-8a63-a4e36e50790a");
await page.waitForTimeout(4500);

const btns = page.getByRole("button", { name: /^download$/i }).filter({ visible: true });
const cnt = await btns.count();
console.log("VISIBLE_DL_BTNS:", cnt);

let targetIdx = -1;
for (let i = 0; i < cnt; i++) {
  const txt = await btns.nth(i).evaluate((el) => {
    let cur = el;
    for (let k = 0; k < 12 && cur; k++) {
      const t = (cur.innerText || "").trim();
      if (/S02:|S01:|Uploaded image|Omni/i.test(t) && t.length < 2000) return t;
      cur = cur.parentElement;
    }
    return "";
  });
  console.log(`BTN[${i}]:`, txt.replace(/\s+/g, " ").slice(0, 160));
  if (/S02:.*early-morning outdoor antique flea market/i.test(txt) && targetIdx === -1) targetIdx = i;
}

if (targetIdx === -1) {
  const body = await page.evaluate(() => document.body.innerText.slice(0, 800));
  console.log("NOT_READY_YET:", body.replace(/\s+/g, " "));
} else {
  const dlPromise = page.waitForEvent("download", { timeout: 90000 });
  await btns.nth(targetIdx).click();
  const dl = await dlPromise;
  const outPath = await fs.resolvePath("out/S02.mp4");
  await dl.saveAs(outPath);
  console.log("SAVED_S02:", dl.suggestedFilename(), "->", outPath);
}
