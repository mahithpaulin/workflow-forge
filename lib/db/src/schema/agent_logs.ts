import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workflowRunsTable } from "./workflow_runs";

export const agentLogsTable = pgTable("agent_logs", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").references(() => workflowRunsTable.id, { onDelete: "cascade" }),
  agentName: text("agent_name").notNull(),
  input: text("input").notNull(),
  output: text("output").notNull(),
  tokensUsed: integer("tokens_used"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAgentLogSchema = createInsertSchema(agentLogsTable).omit({ id: true, createdAt: true });
export type InsertAgentLog = z.infer<typeof insertAgentLogSchema>;
export type AgentLog = typeof agentLogsTable.$inferSelect;
