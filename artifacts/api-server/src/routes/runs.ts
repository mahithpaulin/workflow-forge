import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, workflowsTable, workflowRunsTable, agentLogsTable } from "@workspace/db";
import {
  ListRunsQueryParams,
  GetRunParams,
  RunWorkflowParams,
  RepairWorkflowParams,
  RunWorkflowBody,
  RepairWorkflowBody,
} from "@workspace/api-zod";
import { simulateWorkflowExecution, runRepairAgent } from "../lib/ai-planner";

const router: IRouter = Router();

router.get("/runs", async (req, res): Promise<void> => {
  const params = ListRunsQueryParams.safeParse(req.query);
  const limit = (params.success && params.data.limit) ? params.data.limit : 50;

  let query = db
    .select({
      id: workflowRunsTable.id,
      workflowId: workflowRunsTable.workflowId,
      status: workflowRunsTable.status,
      startedAt: workflowRunsTable.startedAt,
      completedAt: workflowRunsTable.completedAt,
      durationMs: workflowRunsTable.durationMs,
      error: workflowRunsTable.error,
      nodeStatuses: workflowRunsTable.nodeStatuses,
      workflowName: workflowsTable.name,
    })
    .from(workflowRunsTable)
    .leftJoin(workflowsTable, eq(workflowRunsTable.workflowId, workflowsTable.id))
    .$dynamic();

  if (params.success && params.data.status) {
    query = query.where(eq(workflowRunsTable.status, params.data.status));
  }

  const runs = await query.orderBy(desc(workflowRunsTable.startedAt)).limit(limit);
  res.json(runs.map(r => ({ ...r, workflowName: r.workflowName ?? "Unknown" })));
});

router.get("/runs/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [run] = await db.select().from(workflowRunsTable).where(eq(workflowRunsTable.id, id));
  if (!run) { res.status(404).json({ error: "Run not found" }); return; }

  const logs = await db.select().from(agentLogsTable)
    .where(eq(agentLogsTable.runId, id))
    .orderBy(agentLogsTable.createdAt);

  res.json({ ...run, logs });
});

router.post("/workflows/:id/run", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [workflow] = await db.select().from(workflowsTable).where(eq(workflowsTable.id, id));
  if (!workflow) { res.status(404).json({ error: "Workflow not found" }); return; }

  const graph = workflow.graph as { nodes: Array<{ id: string }> };
  const initialNodeStatuses: Record<string, string> = {};
  if (graph?.nodes) {
    for (const node of graph.nodes) {
      initialNodeStatuses[node.id] = "pending";
    }
  }

  const [run] = await db.insert(workflowRunsTable).values({
    workflowId: id,
    status: "running",
    startedAt: new Date(),
    nodeStatuses: initialNodeStatuses,
  }).returning();

  await db.update(workflowsTable)
    .set({ lastRunAt: new Date(), updatedAt: new Date() })
    .where(eq(workflowsTable.id, id));

  simulateWorkflowExecution(run.id, id, graph).catch(() => {});

  res.status(201).json(run);
});

router.post("/workflows/:id/repair", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = RepairWorkflowBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [workflow] = await db.select().from(workflowsTable).where(eq(workflowsTable.id, id));
  if (!workflow) { res.status(404).json({ error: "Workflow not found" }); return; }

  const result = await runRepairAgent(id, parsed.data.runId, parsed.data.errorContext ?? null);
  res.json(result);
});

export default router;
