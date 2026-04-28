import { Router, type IRouter } from "express";
import { ListProtocolsResponse } from "@workspace/api-zod";
import { KNOWN_PROTOCOLS } from "../lib/protocols";

const router: IRouter = Router();

router.get("/protocols", (_req, res): void => {
  res.json(ListProtocolsResponse.parse(KNOWN_PROTOCOLS));
});

export default router;
