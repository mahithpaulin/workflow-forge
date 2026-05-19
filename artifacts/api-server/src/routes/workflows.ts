import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, workflowsTable, workflowRunsTable } from "@workspace/db";
import {
  ListWorkflowsQueryParams,
  CreateWorkflowBody,
  UpdateWorkflowBody,
  GetWorkflowParams,
  UpdateWorkflowParams,
  DeleteWorkflowParams,
} from "@workspace/api-zod";
import { generateWorkflowPlan } from "../lib/ai-planner";

const router: IRouter = Router();

router.get("/workflows", async (req, res): Promise<void> => {
  const params = ListWorkflowsQueryParams.safeParse(req.query);
  let query = db.select().from(workflowsTable).$dynamic();
  if (params.success && params.data.status) {
    query = query.where(eq(workflowsTable.status, params.data.status));
  }
  const workflows = await query.orderBy(desc(workflowsTable.updatedAt));
  res.json(workflows);
});

router.post("/workflows", async (req, res): Promise<void> => {
  const parsed = CreateWorkflowBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, intent, description } = parsed.data;
  const graph = await generateWorkflowPlan(intent);

  const [workflow] = await db.insert(workflowsTable).values({
    name,
    intent,
    description: description ?? null,
    status: "draft",
    graph,
  }).returning();

  res.status(201).json(workflow);
});

router.get("/workflows/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [workflow] = await db.select().from(workflowsTable).where(eq(workflowsTable.id, id));
  if (!workflow) { res.status(404).json({ error: "Workflow not found" }); return; }

  const runs = await db.select().from(workflowRunsTable)
    .where(eq(workflowRunsTable.workflowId, id))
    .orderBy(desc(workflowRunsTable.startedAt))
    .limit(20);

  res.json({ ...workflow, runs });
});

router.patch("/workflows/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateWorkflowBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [workflow] = await db.update(workflowsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(workflowsTable.id, id))
    .returning();

  if (!workflow) { res.status(404).json({ error: "Workflow not found" }); return; }
  res.json(workflow);
});

router.delete("/workflows/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [workflow] = await db.delete(workflowsTable).where(eq(workflowsTable.id, id)).returning();
  if (!workflow) { res.status(404).json({ error: "Workflow not found" }); return; }
  res.sendStatus(204);
});

router.post("/workflows/:id/duplicate", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [original] = await db.select().from(workflowsTable).where(eq(workflowsTable.id, id));
  if (!original) { res.status(404).json({ error: "Workflow not found" }); return; }

  const [copy] = await db.insert(workflowsTable).values({
    name: `${original.name} (copy)`,
    description: original.description,
    intent: original.intent,
    status: "draft",
    graph: original.graph as Record<string, unknown>,
  }).returning();

  res.status(201).json(copy);
});

export default router;
