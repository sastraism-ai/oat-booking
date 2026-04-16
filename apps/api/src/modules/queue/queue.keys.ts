export const queueKey = (eventId: string) => `queue:${eventId}`;
export const userQueueKey = (eventId: string, userId: string) => `queue:user:${eventId}:${userId}`;
export const queueSessionKey = (eventId: string, userId: string) => `queue:session:${eventId}:${userId}`;
export const admittedKey = (eventId: string, userId: string) => `booking:session:user:${userId}:${eventId}`;
export const sessionKey = (sessionId: string) => `booking:session:${sessionId}`;
export const activeKey = (eventId: string) => `booking:active:${eventId}`;
export const lockKey = (eventId: string) => `queue:lock:${eventId}`;
