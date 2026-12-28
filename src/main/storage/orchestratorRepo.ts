import type { OrchestratorPipelineRun } from '@shared/orchestratorTypes';
import { BavaDatabase } from './database';

export class OrchestratorRepository {
  constructor(private readonly db: BavaDatabase) {}

  saveRun(run: OrchestratorPipelineRun): void {
    this.db.run(
      `INSERT INTO orchestrator_runs (id, template_id, status, created_at, payload_json)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         status = excluded.status,
         payload_json = excluded.payload_json`,
      [run.id, run.templateId, run.status, run.createdAt, JSON.stringify(run)]
    );
  }

  listRuns(limit = 20): OrchestratorPipelineRun[] {
    const rows = this.db.getAllRows(
      `SELECT payload_json FROM orchestrator_runs ORDER BY created_at DESC LIMIT ${Math.max(1, Math.min(100, limit))}`
    );
    const runs: OrchestratorPipelineRun[] = [];
    for (const row of rows) {
      if (typeof row.payload_json !== 'string') continue;
      try {
        runs.push(JSON.parse(row.payload_json) as OrchestratorPipelineRun);
      } catch {
        // Ignore corrupted JSON row
      }
    }
    return runs;
  }

  getRun(runId: string): OrchestratorPipelineRun | null {
    const all = this.listRuns(100);
    return all.find((r) => r.id === runId) ?? null;
  }

  deleteRun(runId: string): void {
    this.db.run(`DELETE FROM orchestrator_runs WHERE id = ?`, [runId]);
  }
}
