import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

const jsonResponse = (
  statusCode: number,
  body: unknown,
): APIGatewayProxyResult => ({
  statusCode,
  headers: {
    'content-type': 'application/json',
    'x-powered-by': 'test-claude-nodejs',
  },
  body: JSON.stringify(body),
});

const healthHandler = (): APIGatewayProxyResult =>
  jsonResponse(200, {
    status: 'ok',
    timestamp: new Date().toISOString(),
  });

const notFoundHandler = (): APIGatewayProxyResult =>
  jsonResponse(404, { error: 'Not found' });

const methodNotAllowedHandler = (): APIGatewayProxyResult =>
  jsonResponse(405, { error: 'Method not allowed' });

const healthRoutes = new Set(['/health']);

const handler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  const method = event.httpMethod?.toUpperCase() ?? 'GET';
  const path = event.path;

  if (healthRoutes.has(path)) {
    if (method !== 'GET') return methodNotAllowedHandler();
    return healthHandler();
  }

  return notFoundHandler();
};

export { handler };
