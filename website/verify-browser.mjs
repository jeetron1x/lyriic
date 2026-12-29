import puppeteer from 'puppeteer-core';
import fs from 'fs';

const candidateChromePaths = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const chromePath = candidateChromePaths.find((p) => fs.existsSync(p));
if (!chromePath) {
  throw new Error(
    'Chrome executable not found. Set CHROME_PATH to a valid Chrome/Chromium binary.'
  );
}

async function verify() {
  console.log('--- Launching Chrome for Browser Verification ---');
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();

  const consoleLogs = [];
  const pageErrors = [];

  page.on('console', msg => {
    consoleLogs.push({ type: msg.type(), text: msg.text() });
    if (msg.type() === 'error') {
      console.error('[Browser Console Error]:', msg.text());
    }
  });

  page.on('pageerror', err => {
    pageErrors.push(err.toString());
    console.error('[Browser Page Error]:', err.toString());
  });

  // 1. Desktop Verification (1440x900)
  console.log('\n--- 1. Desktop Verification (1440x900) ---');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle0' });

  // Check title
  const title = await page.title();
  console.log('Page Title:', title);

  // Check horizontal overflow
  const desktopOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  console.log('Desktop Horizontal Overflow:', desktopOverflow ? 'FAIL (Overflow detected)' : 'PASS (No overflow)');

  // Slowly scroll down the entire page
  console.log('Scrolling through page to test GSAP triggers and Lenis...');
  const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < scrollHeight; y += 400) {
    await page.evaluate((scrollPos) => window.scrollTo(0, scrollPos), y);
    await new Promise(r => setTimeout(r, 100));
  }

  // Scroll back to top
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise(r => setTimeout(r, 200));

  // Test Download Modal interaction
  console.log('Testing Download Modal CTA click...');
  // Find button containing Download
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Download for Windows'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 300));

  const modalVisible = await page.evaluate(() => {
    const modal = document.querySelector('#download-modal.is-open[role="dialog"]');
    return !!modal;
  });
  console.log('Download Modal Opened:', modalVisible ? 'PASS' : 'FAIL');

  // Close modal via Escape
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));

  const modalClosed = await page.evaluate(() => {
    return !document.querySelector('#download-modal.is-open[role="dialog"]');
  });
  console.log('Download Modal Closed via Escape:', modalClosed ? 'PASS' : 'FAIL');

  // 2. Mobile Verification (375x812 iPhone / Mobile width)
  console.log('\n--- 2. Mobile Verification (375x812) ---');
  await page.setViewport({ width: 375, height: 812 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise(r => setTimeout(r, 300));

  const mobileOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  console.log('Mobile Horizontal Overflow:', mobileOverflow ? 'FAIL (Overflow detected)' : 'PASS (No overflow)');

  // Scroll mobile page
  const mobileScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < mobileScrollHeight; y += 500) {
    await page.evaluate((scrollPos) => window.scrollTo(0, scrollPos), y);
    await new Promise(r => setTimeout(r, 80));
  }

  // Check interactive HUD sound toggle on the served page
  console.log('\n--- 3. Testing Interactive HUD Sound Toggle ---');
  const soundToggleSuccess = await page.evaluate(() => {
    const btn = document.getElementById('hud-sound-btn');
    if (!btn) return false;
    const before = btn.getAttribute('aria-pressed');
    btn.click();
    const after = btn.getAttribute('aria-pressed');
    btn.click();
    return before === 'false' && after === 'true';
  });
  console.log('Toggled HUD sound button:', soundToggleSuccess ? 'PASS' : 'FAIL');

  await browser.close();

  console.log('\n--- Summary ---');
  const errorCount = consoleErrors(consoleLogs).length;
  console.log('Console Errors:', errorCount);
  console.log('Page Errors:', pageErrors.length);

  const allPassed =
    errorCount === 0 &&
    pageErrors.length === 0 &&
    !desktopOverflow &&
    !mobileOverflow &&
    modalVisible &&
    modalClosed &&
    soundToggleSuccess;

  if (allPassed) {
    console.log('ALL VERIFICATION CHECKS PASSED PERFECTLY!');
  } else {
    console.error('Some checks failed or had errors.');
    process.exitCode = 1;
  }
}

function consoleErrors(logs) {
  return logs.filter(l => l.type === 'error');
}

verify().catch(err => {
  console.error('Verification failed with exception:', err);
  process.exit(1);
});
