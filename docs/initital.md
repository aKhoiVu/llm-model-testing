# Project Structure

## infra
- Written in **TypeScript** using **AWS CDK**
- Component: Route53, API Gateway, Lambda, Postgresql, S3 Bucket.

## server (Backend)
- Framework: **Node.js, TypeScript, Express**
- Routes:
  - `/health` — Health check endpoint
- Testing: **Jest + Supertest**

## Deploy:
- Nodejs on Lambda
- Connect lambda to Postgresql


## Final step
- fix all typescript error
- init git at root level, only one gitignore at root level
- create first commit

## Rule
- Code must follow DRY, SOLID, security principles best practices.
- Code at server is functional programming.
