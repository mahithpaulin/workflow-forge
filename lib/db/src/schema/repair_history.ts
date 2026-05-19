import { pgTable, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workflowRunsTable } from "./workflow_runs";
import { workflowsTable } from "./workflows";

export const repairHistoryTable = pgTable("repair_history", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").notNull().references(() => workflowsTable.id, { onDelete: "cascade" }),
  runId: integer("run_id").notNull().references(() => workflowRunsTable.id, { onDelete: "cascade" }),
  patch: jsonb("patch").notNull().default({}),
  success: boolean("success").notNull().default(false),
  explanation: jsonb("explanation"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertRepairHistorySchema = createInsertSchema(repairHistoryTable).omit({ id: true, createdAt: true });
export type InsertRepairHistory = z.infer<typeof insertRepairHistorySchema>;
export type RepairHistory = typeof repairHistoryTable.$inferSelect;
