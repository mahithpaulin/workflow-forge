import { openai } from "@workspace/integrations-openai-ai-server";
import { db, workflowRunsTable, workflowsTable, agentLogsTable, repairHistoryTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

type GraphNode = {
  id: string;
  type: "http" | "function" | "condition" | "parallel" | "wait" | "connector";
  label: string;
  config: Record<string, unknown>;
  status?: string | null;
};

type GraphEdge = { from: string; to: string; label?: string | null };
type WorkflowGraph = { nodes: GraphNode[]; edges: GraphEdge[] };

export async function generateWorkflowPlan(intent: string): Promise<WorkflowGraph> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 2048,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are a workflow planning AI. Convert natural language intent into a structured workflow DAG.
Return ONLY valid JSON with this exact structure:
{
  "nodes": [{"id": "string", "type": "http|function|condition|parallel|wait|connector", "label": "string", "config": {}}],
  "edges": [{"from": "string", "to": "string", "label": "string or null"}]
}
Node types: http (API calls), function (data transformation), condition (branching logic), parallel (fan-out), wait (delay/event), connector (third-party integration).
Keep graphs focused: 3-8 nodes, meaningful labels, clear flow. Node IDs should be snake_case.`,
        },
        {
          role: "user",
          content: `Create a workflow DAG for this intent: ${intent}`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("Empty response from AI");
    const parsed = JSON.parse(content) as WorkflowGraph;
    if (!parsed.nodes || !parsed.edges) throw new Error("Invalid graph structure");
    return parsed;
  } catch (err) {
    logger.error({ err }, "Failed to generate workflow plan, using fallback");
    return buildFallbackGraph(intent);
  }
}

function buildFallbackGraph(intent: string): WorkflowGraph {
  const words = intent.toLowerCase().split(" ").slice(0, 3).join("_").replace(/[^a-z_]/g, "");
  return {
    nodes: [
      { id: "trigger", type: "function", label: "Trigger", config: { description: "Workflow entry point" } },
      { id: "process_" + words, type: "function", label: intent.slice(0, 40), config: {} },
      { id: "notify", type: "connector", label: "Notify", config: { connector: "slack" } },
      { id: "complete", type: "function", label: "Complete", config: {} },
    ],
    edges: [
      { from: "trigger", to: "process_" + words },
      { from: "process_" + words, to: "notify" },
      { from: "notify", to: "complete" },
    ],
  };
}

export async function simulateWorkflowExecution(
  runId: number,
  workflowId: number,
  graph: { nodes: Array<{ id: string }> },
): Promise<void> {
  const startTime = Date.now();
  const nodes = graph?.nodes ?? [];
  const nodeStatuses: Record<string, string> = {};

  try {
    // Simulate node-by-node execution
    for (const node of nodes) {
      nodeStatuses[node.id] = "running";
      await db.update(workflowRunsTable)
        .set({ nodeStatuses })
        .where(eq(workflowRunsTable.id, runId));

      await sleep(300 + Math.random() * 500);

      const shouldFail = Math.random() < 0.05; // 5% per-node failure rate
      nodeStatuses[node.id] = shouldFail ? "failed" : "completed";

      if (shouldFail) {
        await db.update(workflowRunsTable)
          .set({
            status: "failed",
            completedAt: new Date(),
            durationMs: Date.now() - startTime,
            error: `Node "${node.id}" failed: simulated execution error`,
            nodeStatuses,
          })
          .where(eq(workflowRunsTable.id, runId));

        await db.update(workflowsTable)
          .set({ updatedAt: new Date() })
          .where(eq(workflowsTable.id, workflowId));

        await db.insert(agentLogsTable).values({
          runId,
          agentName: "ExecutionEngine",
          input: `Execute node: ${node.id}`,
          output: `Node "${node.id}" failed with simulated error`,
          tokensUsed: null,
        });

        return;
      }

      await db.insert(agentLogsTable).values({
        runId,
        agentName: "ExecutionEngine",
        input: `Execute node: ${node.id}`,
        output: `Node "${node.id}" completed successfully`,
        tokensUsed: null,
      });
    }

    await db.update(workflowRunsTable)
      .set({
        status: "completed",
        completedAt: new Date(),
        durationMs: Date.now() - startTime,
        nodeStatuses,
      })
      .where(eq(workflowRunsTable.id, runId));

    await db.update(workflowsTable)
      .set({ updatedAt: new Date() })
      .where(eq(workflowsTable.id, workflowId));
  } catch (err) {
    logger.error({ err, runId }, "Execution simulation error");
    await db.update(workflowRunsTable)
      .set({
        status: "failed",
        completedAt: new Date(),
        durationMs: Date.now() - startTime,
        error: "Internal execution error",
        nodeStatuses,
      })
      .where(eq(workflowRunsTable.id, runId));
  }
}

export async function runRepairAgent(
  workflowId: number,
  runId: number,
  errorContext: string | null,
): Promise<{ success: boolean; patch: Record<string, unknown>; explanation: string; newRunId: number | null }> {
  const [run] = await db.select().from(workflowRunsTable).where(eq(workflowRunsTable.id, runId));
  const [workflow] = await db.select().from(workflowsTable).where(eq(workflowsTable.id, workflowId));

  if (!run || !workflow) {
    return { success: false, patch: {}, explanation: "Run or workflow not found", newRunId: null };
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 1024,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are an AI workflow repair agent. Analyze failed workflows and propose fixes.
Return JSON: {"explanation": "what went wrong and what was fixed", "patch": {"type": "retry|config_update|node_replace", "changes": {}}, "confidence": 0.0-1.0}`,
        },
        {
          role: "user",
          content: `Workflow "${workflow.name}" failed.
Error: ${run.error ?? "Unknown error"}
Error context: ${errorContext ?? "None provided"}
Node statuses: ${JSON.stringify(run.nodeStatuses)}
Propose a repair.`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("Empty AI response");
    const repairPlan = JSON.parse(content) as { explanation: string; patch: Record<string, unknown>; confidence: number };

    await db.insert(agentLogsTable).values({
      runId,
      agentName: "RepairAgent",
      input: `Repair workflow ${workflowId} run ${runId}: ${run.error}`,
      output: repairPlan.explanation,
      tokensUsed: response.usage?.total_tokens ?? null,
    });

    await db.insert(repairHistoryTable).values({
      workflowId,
      runId,
      patch: repairPlan.patch,
      success: true,
      explanation: repairPlan.explanation as unknown as Record<string, unknown>,
    });

    // Mark original run as repaired
    await db.update(workflowRunsTable)
      .set({ status: "repaired" })
      .where(eq(workflowRunsTable.id, runId));

    // Start a new run
    const graph = workflow.graph as { nodes: Array<{ id: string }> };
    const nodeStatuses: Record<string, string> = {};
    for (const node of graph?.nodes ?? []) {
      nodeStatuses[node.id] = "pending";
    }
    const [newRun] = await db.insert(workflowRunsTable).values({
      workflowId,
      status: "running",
      startedAt: new Date(),
      nodeStatuses,
    }).returning();

    simulateWorkflowExecution(newRun.id, workflowId, graph).catch(() => {});

    return {
      success: true,
      patch: repairPlan.patch,
      explanation: repairPlan.explanation,
      newRunId: newRun.id,
    };
  } catch (err) {
    logger.error({ err }, "Repair agent failed");
    return {
      success: false,
      patch: {},
      explanation: "AI repair agent encountered an error. Please review the workflow manually.",
      newRunId: null,
    };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
