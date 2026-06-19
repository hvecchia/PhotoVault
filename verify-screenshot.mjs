import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

const errors = [];
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push(err.message));

await page.goto('http://localhost:5174', { waitUntil: 'networkidle', timeout: 15000 });

await page.screenshot({ path: 'C:/Users/fernanda.conte/photovault-verify.png' });

const hasTopBar = await page.locator('header').count();
const hasSidebar = await page.locator('aside').count();
const importBtn = await page.locator('button:has-text("Importar Fotos")').count();
const logoText = await page.locator('text=PhotoVault').count();
const emptyState = await page.locator('text=Nenhuma foto ainda').count();
const emptyHint = await page.locator('text=Importar Fotos').count();

console.log(JSON.stringify({ hasTopBar, hasSidebar, importBtn, logoText, emptyState, emptyHint, consoleErrors: errors }));

await browser.close();
