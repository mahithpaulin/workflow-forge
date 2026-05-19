import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, connectorsTable } from "@workspace/db";
import {
  CreateConnectorBody,
  UpdateConnectorBody,
  GetConnectorParams,
  UpdateConnectorParams,
  DeleteConnectorParams,
  TestConnectorParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/connectors", async (_req, res): Promise<void> => {
  const connectors = await db.select().from(connectorsTable).orderBy(connectorsTable.createdAt);
  res.json(connectors);
});

router.post("/connectors", async (req, res): Promise<void> => {
  const parsed = CreateConnectorBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [connector] = await db.insert(connectorsTable).values({
    name: parsed.data.name,
    type: parsed.data.type,
    description: parsed.data.description ?? null,
    status: "active",
    config: (parsed.data.config as Record<string, unknown>) ?? {},
  }).returning();

  res.status(201).json(connector);
});

router.get("/connectors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [connector] = await db.select().from(connectorsTable).where(eq(connectorsTable.id, id));
  if (!connector) { res.status(404).json({ error: "Connector not found" }); return; }
  res.json(connector);
});

router.patch("/connectors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateConnectorBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const update: Record<string, unknown> = {};
  if (parsed.data.name != null) update.name = parsed.data.name;
  if (parsed.data.description != null) update.description = parsed.data.description;
  if (parsed.data.status != null) update.status = parsed.data.status;
  if (parsed.data.config != null) update.config = parsed.data.config;

  const [connector] = await db.update(connectorsTable).set(update).where(eq(connectorsTable.id, id)).returning();
  if (!connector) { res.status(404).json({ error: "Connector not found" }); return; }
  res.json(connector);
});

router.delete("/connectors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [connector] = await db.delete(connectorsTable).where(eq(connectorsTable.id, id)).returning();
  if (!connector) { res.status(404).json({ error: "Connector not found" }); return; }
  res.sendStatus(204);
});

router.post("/connectors/:id/test", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [connector] = await db.select().from(connectorsTable).where(eq(connectorsTable.id, id));
  if (!connector) { res.status(404).json({ error: "Connector not found" }); return; }

  const start = Date.now();
  let success = true;
  let message = "Connection successful";

  try {
    if (connector.type === "http") {
      const config = connector.config as Record<string, string>;
      if (config.url) {
        const resp = await fetch(config.url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
        success = resp.ok || resp.status < 500;
        message = success ? "Connection successful" : `HTTP ${resp.status}`;
      }
    }
  } catch {
    success = false;
    message = "Connection failed — check configuration";
  }

  await db.update(connectorsTable)
    .set({ status: success ? "active" : "error" })
    .where(eq(connectorsTable.id, id));

  res.json({ success, message, latencyMs: Date.now() - start });
});

export default router;
