await openTab("https://flow.google.com/project/f1c2244e-25ab-48ec-8a63-a4e36e50790a");
await page.waitForTimeout(3500);

// 1. Pick Start frame: s02_start.jpg
await page.locator("button", { hasText: /^Start$/ }).filter({ visible: true }).first().click();
await page.waitForTimeout(2000);
let target = page.getByText("s02_start.jpg", { exact: true }).filter({ visible: true }).first();
if (!(await target.count())) {
  const upTab = page.locator("button, [role=tab]", { hasText: /Uploads|업로드/i }).filter({ visible: true }).first();
  if (await upTab.count()) {
    await upTab.click();
    await page.waitForTimeout(2000);
  }
}
target = page.getByText("s02_start.jpg", { exact: true }).filter({ visible: true }).first();
await target.click();
await page.waitForTimeout(800);
const addPromptBtn = page.locator("button", { hasText: /Add to prompt/i }).filter({ visible: true }).first();
if (await addPromptBtn.count()) {
  await addPromptBtn.click();
  console.log("ADDED_START_FRAME_S02");
}
await page.waitForTimeout(1200);

// 2. Focus prompt input and insert S02 prompt
const promptText = `S02: Duration 8 seconds. 16:9. Authentic handheld 35mm documentary footage at an early-morning outdoor antique flea market, seamlessly continuing the exact same over-the-shoulder shot from behind the collector's right shoulder. His head stays turned downward toward the book so his face never turns to the camera. Holding the thick worn brown calfskin leather-bound antique book in both bare hands over the wooden stall table, he smoothly turns it flat onto his open palms, carefully opens the aged leather cover, and turns gently to a spread near the middle of the book. The aged cream rag paper bends softly as the book opens flat in his hands, angled naturally so the open pages are visible over his shoulder: soft blurred old printed letterpress text on the left page and a quiet, finely engraved monochrome antique map plate showing coastlines and a peninsula in delicate ink lines on the right page. He leans slightly closer to study the open antique map with quiet absorption, his thumbs resting gently along the lower margins to hold the pages steady. Slow, natural, unhurried documentary pace. No pages are torn or removed; it stays one single intact antique book. The wooden crate of books and objects on the table stay fixed and consistent. Softly blurred market visitors stroll slowly past in the background beneath the canvas canopies. Steady overcast morning daylight, subtle organic handheld camera breathing, shallow depth of field. No frontal face, no readable text, no logos, no captions. Silent.`;

const editor = page.locator("[role=textbox], [contenteditable=true], textarea").filter({ visible: true }).first();
await editor.click();
await page.waitForTimeout(400);
await page.keyboard.insertText(promptText);
await page.waitForTimeout(800);

// 3. Submit
const submitBtn = page.locator("button", { hasText: /arrow_forward/i }).filter({ visible: true }).last();
const isDisabled = await submitBtn.isDisabled().catch(() => false);
console.log("SUBMIT_S02_DISABLED:", isDisabled);
await submitBtn.click();
await page.waitForTimeout(6000);

const statusTxt = await page.evaluate(() => document.body.innerText.slice(0, 1000));
console.log("AFTER_SUBMIT_S02:", statusTxt.replace(/\s+/g, " "));
