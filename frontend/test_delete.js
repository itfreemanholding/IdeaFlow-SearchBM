const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:5173/search');
  await page.waitForTimeout(2000);
  
  // Hover over the first column header
  const columnHeader = await page.locator('h3:has-text("Idea Spaces")');
  await columnHeader.hover();
  await page.waitForTimeout(500);
  
  // Find the delete button for the column
  const deleteBtn = await page.locator('button[title="Delete Category"]').first();
  console.log("Found delete btn:", await deleteBtn.count());
  
  await deleteBtn.click();
  await page.waitForTimeout(500);
  
  const confirmBtn = await page.locator('button:has-text("Delete")').first();
  console.log("Confirm btn appeared:", await confirmBtn.count());
  
  if (await confirmBtn.count() > 0) {
      await confirmBtn.click();
      console.log("Clicked Confirm Delete");
      await page.waitForTimeout(1000);
  } else {
      console.log("Confirm button did NOT appear after clicking trash.");
  }
  
  // Now test item delete
  const paramText = await page.locator('p.text-sm.text-slate-700').first();
  await paramText.hover();
  await page.waitForTimeout(500);
  const paramDelete = await page.locator('button[title="Delete item"]').first();
  console.log("Found param delete:", await paramDelete.count());
  
  await paramDelete.click();
  await page.waitForTimeout(1000);
  console.log("Clicked param delete.");
  
  await browser.close();
})();
