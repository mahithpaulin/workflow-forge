import { Router, type IRouter } from "express";
import { desc, count, avg, eq, sql } from "drizzle-orm";
import { db, workflowsTable, workflowRunsTable, connectorsTable, repairHistoryTable } from "@workspace/db";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [workflowStats] = await db.select({
    total: count(),
    active: sql<number>`count(*) filter (where ${workflowsTable.status} = 'active')`,
  }).from(workflowsTable);

  const [runStats] = await db.select({
    total: count(),
    completed: sql<number>`count(*) filter (where ${workflowRunsTable.status} = 'completed')`,
    failed: sql<number>`count(*) filter (where ${workflowRunsTable.status} = 'failed')`,
    repaired: sql<number>`count(*) filter (where ${workflowRunsTable.status} = 'repaired')`,
    pending: sql<number>`count(*) filter (where ${workflowRunsTable.status} = 'pending')`,
    running: sql<number>`count(*) filter (where ${workflowRunsTable.status} = 'running')`,
    avgDurationMs: avg(workflowRunsTable.durationMs),
  }).from(workflowRunsTable);

  const [connectorStats] = await db.select({ total: count() }).from(connectorsTable);
  const [repairStats] = await db.select({ total: count() }).from(repairHistoryTable);

  const total = Number(runStats?.total ?? 0);
  const completed = Number(runStats?.completed ?? 0);
  const repaired = Number(runStats?.repaired ?? 0);
  const successRate = total > 0 ? (completed + repaired) / total : 0;
  const repairRate = total > 0 ? Number(repairStats?.total ?? 0) / total : 0;

  res.json({
    totalWorkflows: Number(workflowStats?.total ?? 0),
    activeWorkflows: Number(workflowStats?.active ?? 0),
    totalRuns: total,
    successRate: Math.round(successRate * 1000) / 1000,
    avgDurationMs: runStats?.avgDurationMs ? Math.round(Number(runStats.avgDurationMs)) : null,
    repairRate: Math.round(repairRate * 1000) / 1000,
    totalConnectors: Number(connectorStats?.total ?? 0),
    runsByStatus: {
      pending: Number(runStats?.pending ?? 0),
      running: Number(runStats?.running ?? 0),
      completed: completed,
      failed: Number(runStats?.failed ?? 0),
      repaired: repaired,
    },
  });
});

router.get("/dashboard/activity", async (req, res): Promise<void> => {
  const params = GetRecentActivityQueryParams.safeParse(req.query);
  const limit = (params.success && params.data.limit) ? params.data.limit : 20;

  const recentRuns = await db
    .select({
      id: workflowRunsTable.id,
      status: workflowRunsTable.status,
      startedAt: workflowRunsTable.startedAt,
      completedAt: workflowRunsTable.completedAt,
      workflowId: workflowRunsTable.workflowId,
      workflowName: workflowsTable.name,
      error: workflowRunsTable.error,
    })
    .from(workflowRunsTable)
    .leftJoin(workflowsTable, eq(workflowRunsTable.workflowId, workflowsTable.id))
    .orderBy(desc(workflowRunsTable.startedAt))
    .limit(limit);

  const activityItems = recentRuns.map((run) => {
    let type: string;
    let message: string;

    if (run.status === "running") {
      type = "run_started";
      message = `Workflow "${run.workflowName ?? "Unknown"}" started execution`;
    } else if (run.status === "completed") {
      type = "run_completed";
      message = `Workflow "${run.workflowName ?? "Unknown"}" completed successfully`;
    } else if (run.status === "failed") {
      type = "run_failed";
      message = `Workflow "${run.workflowName ?? "Unknown"}" failed${run.error ? `: ${run.error}` : ""}`;
    } else if (run.status === "repaired") {
      type = "run_repaired";
      message = `Workflow "${run.workflowName ?? "Unknown"}" was repaired by AI`;
    } else {
      type = "run_started";
      message = `Workflow "${run.workflowName ?? "Unknown"}" queued`;
    }

    return {
      id: run.id,
      type,
      workflowId: run.workflowId,
      workflowName: run.workflowName ?? null,
      message,
      status: run.status,
      createdAt: (run.completedAt ?? run.startedAt).toISOString(),
    };
  });

  res.json(activityItems);
});

router.get("/dashboard/repair-history", async (_req, res): Promise<void> => {
  const repairs = await db
    .select({
      id: repairHistoryTable.id,
      workflowId: repairHistoryTable.workflowId,
      workflowName: workflowsTable.name,
      runId: repairHistoryTable.runId,
      patch: repairHistoryTable.patch,
      success: repairHistoryTable.success,
      createdAt: repairHistoryTable.createdAt,
    })
    .from(repairHistoryTable)
    .leftJoin(workflowsTable, eq(repairHistoryTable.workflowId, workflowsTable.id))
    .orderBy(desc(repairHistoryTable.createdAt))
    .limit(50);

  res.json(repairs.map(r => ({ ...r, workflowName: r.workflowName ?? "Unknown" })));
});

export default router;
