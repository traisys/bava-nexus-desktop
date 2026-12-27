import fs from 'fs';
import os from 'os';
import path from 'path';
import { _electron as electron, expect, test } from '@playwright/test';

const MAIN_ENTRY = path.resolve(__dirname, '../../out/main/index.js');

test.describe('BavaNexus Desktop — Phase 3 Live Sandbox & Approval Flow E2E', () => {
  test('executes Sandbox audit, pauses on Security Approval Card, supports Approve and Deny, and streams logs', async () => {
    const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p3-e2e-'));
    const pageErrors: string[] = [];

    const app = await electron.launch({
      args: [MAIN_ENTRY, `--user-data-dir=${tmpUserData}`, '--disable-gpu'],
      env: {
        ...process.env,
        BAVANEXUS_SKIP_SPLASH: '1'
      }
    });

    try {
      const page = await app.firstWindow();
      page.on('pageerror', (err) => pageErrors.push(err.message));
      await page.waitForSelector('[data-testid="app-shell"]', { timeout: 15_000 });

      // Navigate to Agent Workspace
      await page.getByTestId('nav-workspace').click();
      await expect(page.getByTestId('view-workspace')).toBeVisible();

      // 1. Trigger Sandbox Audit -> wait for live Security Approval Card -> Approve
      await page.getByTestId('run-sandbox-audit-btn').click();
      await expect(page.getByTestId('security-approval-card')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('agent-status-badge')).toContainText('Awaiting Approval');

      await page.getByTestId('approve-btn').click();
      await expect(page.getByTestId('security-approval-card')).toBeHidden({ timeout: 10_000 });
      await expect(page.getByTestId('agent-status-badge')).toContainText('Completed', {
        timeout: 10_000
      });

      // Verify live logs streamed into BottomDrawer Agent Logs tab
      await page.getByTestId('drawer-tab-logs').click();
      await expect(page.getByTestId('bottom-drawer')).toContainText('security.guard');
      await expect(page.getByTestId('bottom-drawer')).toContainText('tool.system');

      // 2. Trigger second run via input -> Deny
      await page.getByTestId('agent-input').fill('Run shell verification');
      await page.getByTestId('agent-send-btn').click();
      await expect(page.getByTestId('security-approval-card')).toBeVisible({ timeout: 10_000 });

      await page.getByTestId('deny-btn').click();
      await expect(page.getByTestId('security-approval-card')).toBeHidden({ timeout: 10_000 });
      await expect(page.getByTestId('agent-status-badge')).toContainText('Completed', {
        timeout: 10_000
      });

      // 3. Verify SandboxGuard path-traversal blocking end-to-end on Research Agent
      await page.getByTestId('agent-card-research').click();
      await page.getByTestId('agent-input').fill('Inspect ../outside-secret.txt traversal');
      await page.getByTestId('agent-send-btn').click();
      await expect(page.getByTestId('agent-status-badge')).toContainText('Completed', {
        timeout: 10_000
      });
      await expect(page.getByTestId('view-workspace')).toContainText('blocked by SandboxGuard');
      await expect(page.getByTestId('bottom-drawer')).toContainText('security.guard');

      expect(pageErrors).toEqual([]);
    } finally {
      await app.close();
      try {
        fs.rmSync(tmpUserData, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
      } catch {
        // Ignore transient Windows Electron cache lock
      }
    }
  });
});
