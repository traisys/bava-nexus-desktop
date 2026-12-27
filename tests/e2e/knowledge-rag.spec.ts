import fs from 'fs';
import os from 'os';
import path from 'path';
import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test';

const MAIN_ENTRY = path.resolve(__dirname, '../../out/main/index.js');

async function launchApp(userDataDir: string): Promise<{ app: ElectronApplication; page: Page }> {
  const app = await electron.launch({
    args: [MAIN_ENTRY, `--user-data-dir=${userDataDir}`, '--disable-gpu'],
    env: {
      ...process.env,
      BAVANEXUS_SKIP_SPLASH: '1'
    }
  });
  const page = await app.firstWindow();
  await page.waitForSelector('[data-testid="app-shell"]', { timeout: 15_000 });
  return { app, page };
}

test.describe('BavaNexus Desktop — Phase 6 Local Knowledge & RAG E2E', () => {
  test('searches built-in collection with citations, creates a new collection, and persists across restart', async () => {
    const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p6-e2e-'));
    const pageErrors: string[] = [];

    try {
      const { app, page } = await launchApp(tmpUserData);
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // Navigate to Knowledge & RAG
      await page.getByTestId('nav-knowledge').click();
      await expect(page.getByTestId('view-knowledge')).toBeVisible();

      // 1. Built-in starter collection & citation hit render immediately
      await expect(page.getByText('BavaNexus Knowledge Base')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('rag-hit-card').first()).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('rag-hit-card').first()).toContainText('safeStorage');

      // 2. Run a live search query
      await page.getByTestId('rag-search-input').fill('SandboxGuard');
      await page.getByTestId('rag-search-btn').click();
      await expect(page.getByTestId('rag-hit-card').first()).toContainText('SandboxGuard');

      // 3. Create a new collection
      await page.getByTestId('rag-new-collection-btn').click();
      await page.getByTestId('rag-new-collection-input').fill('Custom Research Docs');
      await page.getByTestId('rag-create-collection-submit').click();
      await expect(page.getByText('Custom Research Docs')).toBeVisible();

      await page.waitForTimeout(300);
      await app.close();

      // 4. Relaunch and verify SQLite persistence
      const relaunched = await launchApp(tmpUserData);
      try {
        await expect(relaunched.page.getByTestId('view-knowledge')).toBeVisible();
        await expect(relaunched.page.getByText('Custom Research Docs')).toBeVisible({
          timeout: 10_000
        });
      } finally {
        await relaunched.app.close();
      }

      expect(pageErrors).toEqual([]);
    } finally {
      try {
        fs.rmSync(tmpUserData, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
      } catch {
        // Ignore transient Windows Electron cache lock
      }
    }
  });
});
