import { Router } from 'express';
import { healthRoutes } from './health';

export const createRouter = (): Router => {
  const router = Router();
  router.get('/health', healthRoutes.healthHandler);
  return router;
};
