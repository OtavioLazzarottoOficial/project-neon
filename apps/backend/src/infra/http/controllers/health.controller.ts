import type { Request, Response } from "express";

export class HealthController {
  handle(_req: Request, res: Response): void {
    res.json({ message: "API funcionando!", timestamp: new Date().toISOString() });
  }
}
