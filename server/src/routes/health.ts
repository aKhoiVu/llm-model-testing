import type { AppHandler, HealthResponse } from '../types';

const buildHealthResponse = (): HealthResponse => ({
  status: 'ok',
  timestamp: new Date().toISOString(),
});

const healthHandler: AppHandler = (_req, res) => {
  res.status(200).json(buildHealthResponse());
};

export const healthRoutes = { healthHandler };
