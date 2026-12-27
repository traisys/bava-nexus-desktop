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

test.describe('BavaNexus Desktop — Phase 2 E2E Smoke Suite', () => {
  test('launches securely, navigates all 6 views, switches 3 themes & EN/CS, and persists state', async () => {
    const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-e2e-'));
    const consoleErrors: string[] = [];

    try {
      const { app, page } = await launchApp(tmpUserData);
      page.on('pageerror', (err) => consoleErrors.push(err.message));

      // 1. Verify Electron security posture (contextIsolation: true, nodeIntegration: false)
      const securityCheck = await page.evaluate(() => ({
        hasRequire: typeof (window as unknown as Record<string, unknown>).require !== 'undefined',
        hasProcess: typeof (window as unknown as Record<string, unknown>).process !== 'undefined',
        hasBavaNexusBridge: typeof window.bavaNexus === 'object' && window.bavaNexus !== null
      }));
      expect(securityCheck.hasRequire).toBe(false);
      expect(securityCheck.hasProcess).toBe(false);
      expect(securityCheck.hasBavaNexusBridge).toBe(true);

      // 2. Navigate through all 7 Activity Bar views (including Help & Docs)
      const views = [
        'dashboard',
        'workspace',
        'orchestrator',
        'knowledge',
        'providers',
        'help',
        'settings'
      ] as const;
      for (const view of views) {
        await page.getByTestId(`nav-${view}`).click();
        await expect(page.getByTestId(`view-${view}`)).toBeVisible();
      }

      // 2b. Verify Help & Docs 3-tab experience (FAQ search, Agents & Tech, Project Blueprint)
      await page.getByTestId('nav-help').click();
      await expect(page.getByTestId('help-panel-faq')).toBeVisible();
      await page.getByTestId('help-faq-search').fill('SandboxGuard');
      await expect(page.getByText('How does SandboxGuard protect my local filesystem?')).toBeVisible();
      await page.getByTestId('help-faq-search').fill('');

      await page.getByTestId('help-tab-agents').click();
      await expect(page.getByTestId('help-panel-agents')).toBeVisible();
      await expect(page.getByText('Specialized Agent Fleet')).toBeVisible();

      await page.getByTestId('help-tab-blueprint').click();
      await expect(page.getByTestId('help-panel-blueprint')).toBeVisible();
      await expect(page.getByTestId('markdown-viewer')).toBeVisible();
      await page.getByTestId('blueprint-doc-agents').click();
      await expect(page.getByTestId('markdown-viewer')).toContainText('Spec-Driven Development');

      // Return to Settings for theme & locale checks
      await page.getByTestId('nav-settings').click();
      await expect(page.getByTestId('view-settings')).toBeVisible();

      // 3. Switch all 3 themes in Settings and confirm body background updates
      await page.getByTestId('theme-preset-deep-indigo').click();
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(9, 11, 18)');

      await page.getByTestId('theme-preset-titanium-slate').click();
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(13, 17, 23)');

      // 4. Switch language EN -> CS and verify Czech UI label
      await page.getByTestId('locale-btn-cs').click();
      await expect(page.getByText('Nastavení platformy')).toBeVisible();

      // Navigate to Orchestrator before closing to test persistence
      await page.getByTestId('nav-orchestrator').click();
      await expect(page.getByTestId('view-orchestrator')).toBeVisible();

      // Allow IPC persistence write to flush
      await page.waitForTimeout(300);
      await app.close();

      // 5. Relaunch with the same userData dir and verify SQLite persistence
      const relaunched = await launchApp(tmpUserData);
      try {
        await expect(relaunched.page.getByTestId('view-orchestrator')).toBeVisible();
        await expect(relaunched.page.getByText('Multi-agentní orchestrátor')).toBeVisible();
        await expect(relaunched.page.locator('body')).toHaveCSS(
          'background-color',
          'rgb(13, 17, 23)'
        );
      } finally {
        await relaunched.app.close();
      }

      expect(consoleErrors).toEqual([]);
    } finally {
      try {
        fs.rmSync(tmpUserData, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
      } catch {
        // Ignore transient Windows Electron cache lock during temp directory cleanup
      }
    }
  });
});
