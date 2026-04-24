# BFHL REST API + Frontend

Node.js implementation for the SRM Full Stack Engineering challenge.

## What Is Implemented

- POST /bfhl endpoint with all hierarchy processing rules from the paper
- CORS enabled for evaluator calls from different origins
- Single-page frontend that submits data to /bfhl and renders structured output
- Full automated test suite for rule compliance and endpoint behavior

## Tech Stack

- Node.js
- Express
- Vanilla HTML, CSS, JavaScript

## Local Setup

1. Install dependencies:
   npm install
2. Create environment file:
   copy .env.example .env
3. Update .env with your real details:
   - USER_ID in fullname_ddmmyyyy format
   - EMAIL_ID as your college email
   - COLLEGE_ROLL_NUMBER as your roll number
4. Run in development:
   npm run dev

Local URLs:

- API health: http://localhost:3000/health
- API endpoint: http://localhost:3000/bfhl
- Frontend: http://localhost:3000

## API Contract

Endpoint: POST /bfhl

Request body example:

{
  "data": ["A->B", "A->C", "B->D"]
}

Response includes:

- user_id
- email_id
- college_roll_number
- hierarchies
- invalid_entries
- duplicate_edges
- summary

## Testing

Run all tests:

npm test

Current suite validates:

- all invalid input examples from the paper
- whitespace trimming behavior
- duplicate edge handling once per repeated edge
- multi-parent first-parent-wins behavior
- multi-tree output
- cycle detection and pure-cycle root fallback
- depth calculation
- summary tie-breaker and counts
- CORS and /bfhl route behavior
- performance target check under 3 seconds for around 50 entries

## Vercel Deployment (Ready)

This repo includes:

- api/bfhl.js for serverless BFHL endpoint
- api/health.js for health endpoint
- vercel.json for rewrites so evaluator can call /bfhl directly

Deploy steps:

1. Push this project to a public GitHub repository.
2. Import the repo in Vercel.
3. In Project Settings > Environment Variables, add:
   - USER_ID
   - EMAIL_ID
   - COLLEGE_ROLL_NUMBER
4. Deploy.

After deploy:

- Hosted API base URL: https://your-vercel-domain.vercel.app
- Evaluator endpoint: https://your-vercel-domain.vercel.app/bfhl
- Hosted frontend URL: https://your-vercel-domain.vercel.app

## Optional Render Deployment

render.yaml is included if you also want Render deployment.
