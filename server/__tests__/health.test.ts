import request from 'supertest';
import express from 'express';
import { createRouter } from '../src/routes';
import type { HealthResponse } from '../src/types';

const buildAppForTest = (): express.Express => {
  const app = express();
  app.use(express.json());
  app.use(createRouter());
  return app;
};

describe('Health Route', () => {
  const app = buildAppForTest();

  it('should return 200 and health status', async () => {
    const response = await request(app).get('/health').expect(200);

    const body: HealthResponse = response.body;
    expect(body.status).toBe('ok');
    expect(body.timestamp).toBeTruthy();
  });

  it('should return content-type application/json', async () => {
    const response = await request(app)
      .get('/health')
      .expect('content-type', /application\/json/);

    expect(response.body).toHaveProperty('status');
    expect(response.body).toHaveProperty('timestamp');
  });
});
