await openTab("https://flow.google.com/project/f1c2244e-25ab-48ec-8a63-a4e36e50790a");
await page.waitForTimeout(4000);
const filePath = await fs.resolvePath("in/s02_start.jpg");

const addBtn = page.getByRole("button", { name: /^add_2$|^add$|Add media|미디어/i }).filter({ visible: true }).first();
await addBtn.click();
await page.evaluate(() => new Promise(r => setTimeout(r, 1200)));

const fi = page.locator("input[type=file]").first();
if (await fi.count()) {
  await fi.setInputFiles(filePath);
  console.log("UPLOADED_VIA_INPUT:s02_start.jpg");
} else {
  const item = page.getByRole("menuitem", { name: /Upload|업로드/i }).first();
  if (await item.count()) {
    const fcP = page.waitForEvent("filechooser", { timeout: 15000 });
    await item.click();
    const fc = await fcP;
    await fc.setFiles(filePath);
    console.log("UPLOADED_VIA_MENUITEM:s02_start.jpg");
  } else {
    throw new Error("No upload trigger found");
  }
}
await page.evaluate(() => new Promise(r => setTimeout(r, 7000)));
console.log("UPLOAD_S02_DONE");
