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

test.describe('BavaNexus Desktop — Phase 4.5 General AI Chat E2E', () => {
  test('sends message, copies question/answer/full chat, regenerates reply, and persists across restart', async () => {
    const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p45-chat-e2e-'));
    const pageErrors: string[] = [];

    try {
      const { app, page } = await launchApp(tmpUserData);
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // Navigate to General AI Chat (8th view)
      await page.getByTestId('nav-chat').click();
      await expect(page.getByTestId('view-chat')).toBeVisible();
      await expect(page.getByTestId('chat-empty-state')).toBeVisible();

      // 1. Send a message in Sandbox Mode
      await page.getByTestId('chat-input').fill('Explain BavaNexus Sandbox Mode');
      await page.getByTestId('chat-send-btn').click();

      await expect(page.getByTestId('chat-msg-user')).toBeVisible();
      await expect(page.getByTestId('chat-msg-assistant')).toBeVisible();
      await expect(page.getByTestId('chat-msg-assistant')).toContainText(
        'Explain BavaNexus Sandbox Mode'
      );

      // 2. Test Copy Question, Copy Answer, Copy Full Chat, and Regenerate
      await page.getByTestId('chat-copy-msg-user').click();
      await page.getByTestId('chat-copy-msg-assistant').click();
      await page.getByTestId('chat-copy-all').click();
      await expect(page.getByTestId('chat-copy-all')).toContainText('Copied');

      await page.getByTestId('chat-regenerate-btn').click();
      await expect(page.getByTestId('chat-msg-assistant')).toBeVisible();

      // Allow SQLite persistence flush
      await page.waitForTimeout(300);
      await app.close();

      // 3. Relaunch and verify chat history persisted in SQLite
      const relaunched = await launchApp(tmpUserData);
      try {
        await expect(relaunched.page.getByTestId('view-chat')).toBeVisible();
        await expect(relaunched.page.getByTestId('chat-msg-user')).toContainText(
          'Explain BavaNexus Sandbox Mode'
        );
        await expect(relaunched.page.getByTestId('chat-msg-assistant')).toBeVisible();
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
