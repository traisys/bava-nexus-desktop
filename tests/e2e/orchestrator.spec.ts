import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Page
} from '@playwright/test';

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

test.describe('BavaNexus Desktop — Phase 7 Multi-Agent Orchestrator E2E', () => {
  test('runs a live multi-agent pipeline, inspects Markdown artifact handoffs, and persists history across restart', async () => {
    const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p7-e2e-'));
    const pageErrors: string[] = [];

    try {
      const { app, page } = await launchApp(tmpUserData);
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // 1. Navigate to Orchestrator view
      await page.getByTestId('nav-orchestrator').click();
      await expect(page.getByTestId('view-orchestrator')).toBeVisible();

      // 2. Enter custom goal and launch sequential pipeline
      const goalText = 'E2E Orchestrator Pipeline Verification';
      await page.getByTestId('orchestrator-goal-input').fill(goalText);
      await page.getByTestId('orchestrator-run-btn').click();

      // 3. Wait for all 3 stages to complete in Sandbox Mode
      await expect(page.getByTestId('orchestrator-stage-card-research')).toContainText(
        'Completed',
        { timeout: 15_000 }
      );
      await expect(page.getByTestId('orchestrator-stage-card-coding')).toContainText('Completed', {
        timeout: 15_000
      });
      await expect(page.getByTestId('orchestrator-stage-card-workspace')).toContainText(
        'Completed',
        { timeout: 15_000 }
      );

      // 4. Inspect Coding stage handoff artifact in Markdown viewer
      await page.getByTestId('orchestrator-stage-card-coding').click();
      await expect(page.getByTestId('orchestrator-artifact-inspector')).toContainText(
        'Implementation & Patch Plan'
      );

      await page.waitForTimeout(300);
      await app.close();

      // 5. Relaunch Electron and verify SQLite run history persisted
      const relaunched = await launchApp(tmpUserData);
      try {
        await expect(relaunched.page.getByTestId('view-orchestrator')).toBeVisible();
        await expect(relaunched.page.getByText(goalText, { exact: true })).toBeVisible({
          timeout: 10_000
        });
        await expect(relaunched.page.getByTestId('orchestrator-stage-card-workspace')).toContainText(
          'Completed'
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
