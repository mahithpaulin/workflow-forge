import { Router, type IRouter } from "express";
import healthRouter from "./health";
import workflowsRouter from "./workflows";
import runsRouter from "./runs";
import connectorsRouter from "./connectors";
import dashboardRouter from "./dashboard";
import agentRouter from "./agent";
import openaiRouter from "./openai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(workflowsRouter);
router.use(runsRouter);
router.use(connectorsRouter);
router.use(dashboardRouter);
router.use(agentRouter);
router.use(openaiRouter);

export default router;
