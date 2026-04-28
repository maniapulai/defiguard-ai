import { Router, type IRouter } from "express";
import healthRouter from "./health";
import walletRouter from "./wallet";
import protocolsRouter from "./protocols";

const router: IRouter = Router();

router.use(healthRouter);
router.use(walletRouter);
router.use(protocolsRouter);

export default router;
