import type { Request, Response, NextFunction } from 'express';

export type AppRequest = Request;
export type AppResponse = Response;
export type AppNextFunction = NextFunction;
export type AppHandler = (
  req: AppRequest,
  res: AppResponse,
  next: AppNextFunction,
) => void | Promise<void>;

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
}
