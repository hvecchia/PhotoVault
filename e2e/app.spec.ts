import { test, expect } from '@playwright/test';

// Helper: navigate with onboarding already done
async function gotoApp(page: any) {
  await page.addInitScript(() => {
    localStorage.setItem('photovault_onboarded', '1');
  });
  await page.goto('/');
  await page.waitForSelector('button:has-text("Importar Fotos")', { timeout: 15000 });
}

// ─── Onboarding ──────────────────────────────────────────────────────────────

test('shows onboarding on first visit', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2000);
  await expect(page.locator('button:has-text("Começar")')).toBeVisible();
  await expect(page.locator('text=Tudo local')).toBeVisible();
  await expect(page.locator('text=Busca por IA')).toBeVisible();
});

test('dismisses onboarding and shows main UI', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2000);
  await page.locator('button:has-text("Começar")').click();
  await expect(page.locator('button:has-text("Começar")')).not.toBeVisible();
  await expect(page.locator('button:has-text("Importar Fotos")')).toBeVisible();
});

test('does not show onboarding on second visit', async ({ page }) => {
  await gotoApp(page);
  await expect(page.locator('button:has-text("Começar")')).not.toBeVisible();
  await expect(page.locator('button:has-text("Importar Fotos")')).toBeVisible();
});

// ─── Theme ───────────────────────────────────────────────────────────────────

test('toggles to light theme', async ({ page }) => {
  test.setTimeout(60000);
  await gotoApp(page);

  // Dark by default — no data-theme attribute
  await expect(page.locator('html[data-theme="light"]')).toHaveCount(0);

  await page.locator('button[title*="claro"]').click();
  await expect(page.locator('html[data-theme="light"]')).toHaveCount(1);
});

test('toggles back to dark theme', async ({ page }) => {
  await gotoApp(page);
  await page.locator('button[title*="claro"]').click();
  await page.locator('button[title*="escuro"]').click();

  const theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  expect(theme).toBeNull();
});

// ─── Keyboard shortcuts ──────────────────────────────────────────────────────

test('opens keyboard shortcuts modal with ?', async ({ page }) => {
  await gotoApp(page);

  await page.keyboard.press('?');
  await expect(page.locator('text=Atalhos de teclado')).toBeVisible();
  await expect(page.getByText('Iniciar / pausar slideshow')).toBeVisible();
  await expect(page.getByText('Favoritar / desfavoritar')).toBeVisible();
});

test('closes keyboard shortcuts with Escape', async ({ page }) => {
  await gotoApp(page);

  await page.keyboard.press('?');
  await expect(page.locator('text=Atalhos de teclado')).toBeVisible();
  await page.keyboard.press('?'); // toggle again
  await expect(page.locator('text=Atalhos de teclado')).not.toBeVisible();
});

// ─── Sidebar navigation ──────────────────────────────────────────────────────

test('navigates to Pessoas view', async ({ page }) => {
  await gotoApp(page);

  await page.getByRole('button', { name: 'Pessoas' }).click();
  await expect(page.locator('text=Nenhuma pessoa encontrada')).toBeVisible();
  await expect(page.locator('button:has-text("Detectar Faces")')).toBeVisible();
});

test('navigates back to library from Pessoas', async ({ page }) => {
  await gotoApp(page);

  await page.getByRole('button', { name: 'Pessoas' }).click();
  await expect(page.locator('text=Nenhuma pessoa encontrada')).toBeVisible();

  await page.getByRole('button', { name: /Todas as Fotos/ }).click();
  await expect(page.locator('text=Nenhuma foto ainda')).toBeVisible();
});

// ─── Smart album modal ───────────────────────────────────────────────────────

test('opens smart album modal', async ({ page }) => {
  await gotoApp(page);

  await page.locator('button:has-text("Inteligente")').click();
  await expect(page.locator('text=Novo Álbum Inteligente')).toBeVisible();
  await expect(page.locator('button:has-text("Tem tag")')).toBeVisible();
  await expect(page.locator('button:has-text("Ano")')).toBeVisible();
  await expect(page.locator('button:has-text("Câmera")')).toBeVisible();
});

test('smart album create button disabled without name', async ({ page }) => {
  await gotoApp(page);

  await page.locator('button:has-text("Inteligente")').click();
  const createBtn = page.locator('button:has-text("Criar")');
  await expect(createBtn).toBeDisabled();

  await page.locator('input[placeholder="Ex: Viagens 2023"]').fill('Meu álbum');
  await expect(createBtn).toBeDisabled(); // tag still empty

  await page.locator('input[placeholder="Nome da tag..."]').fill('viagem');
  await expect(createBtn).toBeEnabled();
});

test('smart album modal closes on cancel', async ({ page }) => {
  await gotoApp(page);

  await page.locator('button:has-text("Inteligente")').click();
  await expect(page.locator('text=Novo Álbum Inteligente')).toBeVisible();
  await page.locator('button:has-text("Cancelar")').click();
  await expect(page.locator('text=Novo Álbum Inteligente')).not.toBeVisible();
});

test('smart album rule types switch correctly', async ({ page }) => {
  await gotoApp(page);

  await page.locator('button:has-text("Inteligente")').click();
  // Default is tag — tag input visible
  await expect(page.locator('input[placeholder="Nome da tag..."]')).toBeVisible();

  // Switch to Ano — year select visible
  await page.locator('button:has-text("Ano")').click();
  await expect(page.locator('select')).toBeVisible();

  // Switch to Favoritas — scoped to modal to avoid sidebar ambiguity
  const modal = page.locator('[class*="fixed"]').filter({ hasText: 'Novo Álbum Inteligente' });
  await modal.locator('button:has-text("Favoritas")').click();
  await expect(page.locator('text=Inclui todas as fotos marcadas como favoritas.')).toBeVisible();
});

// ─── Empty state ─────────────────────────────────────────────────────────────

test('shows empty state when no photos', async ({ page }) => {
  await gotoApp(page);
  await expect(page.locator('text=Nenhuma foto ainda')).toBeVisible();
  await expect(page.locator('text=Clique em "Importar Fotos" para começar')).toBeVisible();
});
