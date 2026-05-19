import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { AgentChatBody, AgentPlanBody } from "@workspace/api-zod";
import { generateWorkflowPlan } from "../lib/ai-planner";

const router: IRouter = Router();

router.post("/agent/chat", async (req, res): Promise<void> => {
  const parsed = AgentChatBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 2048,
      stream: true,
      messages: [
        {
          role: "system",
          content: `You are Forge, an AI workflow planning assistant for the Workflow Forge platform. 
You help users design automation workflows by understanding their business goals.
When users describe what they want to automate, ask clarifying questions and suggest workflow structures.
Be concise, technical, and helpful. Focus on: trigger conditions, steps/actions, error handling, and integrations needed.
Format workflow plans clearly with numbered steps.`,
        },
        {
          role: "user",
          content: parsed.data.message,
        },
      ],
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ content: "I encountered an error. Please try again.", done: true })}\n\n`);
    res.end();
  }
});

router.post("/agent/plan", async (req, res): Promise<void> => {
  const parsed = AgentPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const graph = await generateWorkflowPlan(parsed.data.intent);

  // Extract entities and actions from the graph
  const entities = [...new Set(graph.nodes.map(n => n.config?.connector as string).filter(Boolean))];
  const actions = graph.nodes.map(n => n.label);
  const constraints: string[] = [];

  if (graph.nodes.some(n => n.type === "condition")) {
    constraints.push("conditional_branching");
  }
  if (graph.nodes.some(n => n.type === "parallel")) {
    constraints.push("parallel_execution");
  }

  res.json({
    goal: parsed.data.intent.split(" ").slice(0, 5).join(" ") + "...",
    entities: entities.length > 0 ? entities : ["workflow_engine"],
    actions,
    constraints,
    graph,
    explanation: `Generated a ${graph.nodes.length}-step workflow with ${graph.edges.length} transitions based on your intent.`,
  });
});

export default router;
