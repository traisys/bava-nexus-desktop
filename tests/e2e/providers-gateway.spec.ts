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

test.describe('BavaNexus Desktop — Phase 4 Model Provider Gateway E2E', () => {
  test('renders all 7 providers, runs Test Connection, configures Custom provider, and persists across restart', async () => {
    const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p4-e2e-'));
    const pageErrors: string[] = [];

    try {
      const { app, page } = await launchApp(tmpUserData);
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // Navigate to Models & Providers
      await page.getByTestId('nav-providers').click();
      await expect(page.getByTestId('view-providers')).toBeVisible();

      // Verify all 7 provider cards render
      const providerIds = [
        'sandbox',
        'openai',
        'gemini',
        'claude',
        'nvidia',
        'openrouter',
        'custom'
      ] as const;
      for (const id of providerIds) {
        await expect(page.getByTestId(`provider-card-${id}`)).toBeVisible();
      }

      // 1. Test Connection on Sandbox succeeds offline
      await page.getByTestId('provider-test-sandbox').click();
      await expect(page.getByTestId('provider-test-result-sandbox')).toContainText(
        'Sandbox Mode online'
      );

      // 2. Test Connection on NVIDIA NIM without key returns clean error
      await page.getByTestId('provider-test-nvidia').click();
      await expect(page.getByTestId('provider-test-result-nvidia')).toContainText(
        'Missing API key'
      );

      // 3. Configure Custom OpenAI-Compatible provider and save
      await page.getByTestId('provider-config-custom').click();
      await page.getByTestId('provider-dialog-model').fill('qwen2.5-coder:14b');
      await page.getByTestId('provider-dialog-baseurl').fill('http://localhost:11434/v1');
      await page.getByTestId('provider-dialog-save').click();

      await expect(page.getByTestId('provider-card-custom')).toContainText('qwen2.5-coder:14b');

      // 3b. Reassign Research Agent to Custom provider and verify persistence across restart
      const researchSelect = page.getByTestId('agent-provider-select-research');
      await researchSelect.locator('..').click();
      await page.getByRole('option', { name: 'Custom OpenAI-Compatible' }).click();
      await expect(researchSelect).toHaveValue('custom');

      // Allow SQLite flush
      await page.waitForTimeout(300);
      await app.close();

      // 4. Relaunch and verify SQLite persistence for both provider config & agent assignment
      const relaunched = await launchApp(tmpUserData);
      try {
        await relaunched.page.getByTestId('nav-providers').click();
        await expect(relaunched.page.getByTestId('provider-card-custom')).toContainText(
          'qwen2.5-coder:14b'
        );
        await expect(
          relaunched.page.getByTestId('agent-provider-select-research')
        ).toHaveValue('custom');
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
