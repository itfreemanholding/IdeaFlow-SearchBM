const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:5173/search');
  await page.waitForTimeout(2000);
  
  // Find the first column header
  const columnHeader = await page.locator('h3:has-text("Idea Spaces")');
  await columnHeader.hover();
  await page.waitForTimeout(500);
  
  // Find the delete button for the column
  const deleteBtn = await page.locator('button[title="Delete Category"]').first();
  const box = await deleteBtn.boundingBox();
  console.log("Found delete btn at:", box);
  
  if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(500);
      
      const confirmBtn = await page.locator('button:has-text("Delete")').first();
      console.log("Confirm btn appeared:", await confirmBtn.count());
  }
  
  await browser.close();
})();
