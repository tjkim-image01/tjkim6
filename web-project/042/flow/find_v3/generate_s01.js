await openTab("https://flow.google.com/project/f1c2244e-25ab-48ec-8a63-a4e36e50790a");
await page.waitForTimeout(3500);

// 1. Pick Start frame: find_v3_start.jpg
await page.locator("button", { hasText: /^Start$/ }).filter({ visible: true }).first().click();
await page.waitForTimeout(1500);
await page.getByText("find_v3_start.jpg", { exact: true }).filter({ visible: true }).first().click();
await page.waitForTimeout(800);
const addPromptBtn = page.locator("button", { hasText: /Add to prompt/i }).filter({ visible: true }).first();
if (await addPromptBtn.count()) {
  await addPromptBtn.click();
  console.log("ADDED_START_FRAME");
}
await page.waitForTimeout(1200);

// 2. Focus prompt input and insert S01 prompt
const promptText = `S01: Duration 8 seconds. 16:9. Authentic handheld 35mm documentary footage at an early-morning outdoor antique flea market. Seen from behind over the collector's right shoulder, his face never comes into view. The middle-aged Korean man in the dark charcoal-navy jacket and cross-body bag gently checks the antique leather-bound books lined up in the wooden crate on the weathered wooden stall table. His right fingers lightly brush the adjacent spine, then grip the taller, thick worn warm-brown calfskin leather-bound book sticking up from the center of the crate. Slowly and carefully, he pulls that single tall brown leather book straight upward out of the wooden crate, brings it gently down into both bare hands over the wooden table in front of the crate, and tilts it slightly in his palms to examine its aged leather cover and worn spine. Slow, deliberate, unhurried documentary pace. The remaining books in the crate, the small stack of two books, and the folded cream paper on the table stay fixed and consistent. Softly blurred market visitors walk slowly past in the background beneath the canvas canopies. Natural overcast morning daylight, subtle organic handheld camera breathing, shallow depth of field. No faces shown, no morphing objects, no readable text, no logos, no captions. Silent.`;

const editor = page.locator("[role=textbox], [contenteditable=true], textarea").filter({ visible: true }).first();
await editor.click();
await page.waitForTimeout(400);
await page.keyboard.insertText(promptText);
await page.waitForTimeout(800);

// 3. Submit
const submitBtn = page.locator("button", { hasText: /arrow_forward/i }).filter({ visible: true }).last();
const isDisabled = await submitBtn.isDisabled().catch(() => false);
console.log("SUBMIT_DISABLED:", isDisabled);
await submitBtn.click();
await page.waitForTimeout(6000);

const statusTxt = await page.evaluate(() => document.body.innerText.slice(0, 1000));
console.log("AFTER_SUBMIT:", statusTxt.replace(/\s+/g, " "));
