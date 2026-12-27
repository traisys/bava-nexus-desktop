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

test.describe('BavaNexus Desktop — Phase 5 Live Workspace, Editor, PowerShell & PermissionMode E2E', () => {
  test('edits and saves a real workspace file, runs a live PowerShell command, and persists PermissionMode', async () => {
    const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p5-e2e-'));
    const pageErrors: string[] = [];

    try {
      const { app, page } = await launchApp(tmpUserData);
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // Navigate to Agent Workspace
      await page.getByTestId('nav-workspace').click();
      await expect(page.getByTestId('view-workspace')).toBeVisible();

      // 1. Verify real seeded README.md loads in the live editor (no fake BavaAgentCore mockup)
      const editor = page.getByTestId('workspace-code-editor');
      await expect(editor).toBeVisible({ timeout: 10_000 });
      await expect(editor).toContainText('Coding Agent Isolated Workspace');

      // 2. Edit and save the real file on disk
      await editor.fill('# Coding Agent Live Edit\nVerified in Phase 5 E2E.\n');
      await page.getByTestId('workspace-save-file-btn').click();
      await expect(page.getByTestId('workspace-save-file-btn')).toBeHidden({ timeout: 5_000 });

      // 3. Switch PermissionMode to 'strict' via inline selector
      const permSelect = page.getByTestId('workspace-permission-select');
      await permSelect.locator('..').click();
      await page.getByRole('option', { name: /Strict/i }).click();
      await expect(permSelect).toHaveValue('strict');

      // 4. Execute a real PowerShell command inside BottomDrawer
      const shellInput = page.getByTestId('drawer-shell-input');
      await shellInput.fill('echo BavaNexusPhase5OK');
      await shellInput.press('Enter');
      await expect(page.getByTestId('bottom-drawer')).toContainText('BavaNexusPhase5OK', {
        timeout: 15_000
      });

      await page.waitForTimeout(300);
      await app.close();

      // 5. Relaunch and verify both edited file content and PermissionMode persisted
      const relaunched = await launchApp(tmpUserData);
      try {
        await expect(relaunched.page.getByTestId('view-workspace')).toBeVisible();
        await expect(relaunched.page.getByTestId('workspace-code-editor')).toContainText(
          'Verified in Phase 5 E2E.'
        );
        await expect(relaunched.page.getByTestId('workspace-permission-select')).toHaveValue(
          'strict'
        );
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
