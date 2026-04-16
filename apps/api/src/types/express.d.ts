import type { Role } from "@oat/shared";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      user?: {
        id: string;
        role: Role;
        sessionId: string;
      };
    }
  }
}

export {};
