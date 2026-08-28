# test-claude-nodejs

A serverless Node.js application deployed on AWS Lambda with PostgreSQL and S3, managed via AWS CDK.

## Project Structure

```
.
├── infra/          # AWS CDK infrastructure (TypeScript)
├── server/         # Backend application (Node.js, TypeScript, Express)
└── README.md
```

## Setup

```bash
# Install dependencies
npm ci

# Build
npm run build

# Deploy infrastructure
cd infra && npx cdk deploy
```

## API

- `GET /health` — Health check endpoint
