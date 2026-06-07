import { Router, type IRouter } from "express";
import { requireAuth } from "../middleware/auth";
import authRouter from "./auth";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import suppliersRouter from "./suppliers";
import itemsRouter from "./items";
import movementsRouter from "./movements";
import outwardsRouter from "./outwards";
import dashboardRouter from "./dashboard";
import usersRouter from "./users";

const router: IRouter = Router();

// Public routes
router.use(healthRouter);
router.use(authRouter);

// Apply auth middleware globally to everything below
router.use(requireAuth);

// Protected routes - mounted without prefix (each router has its own paths)
router.use(categoriesRouter);
router.use(suppliersRouter);
router.use(itemsRouter);
router.use(movementsRouter);
router.use(outwardsRouter);
router.use(dashboardRouter);
router.use(usersRouter);

export default router;
