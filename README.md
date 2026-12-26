# Coach API

My leadership coach behind a NestJS API. POST /coach with a userId and message, GET /health. API key header when API_KEY is set, per-user rate limit, every request logs tokens, latency, escalation and cost to api-cost-log.jsonl.

Same rules as the Mastra coach: questions before advice, GROW underneath, escalate only harm, harassment or discrimination, formal HR or legal, crisis, or insistence on a human. First test: missed deadlines coached with questions, escalated false, 1055ms, $0.000082.

Run: npm install, set DEEPSEEK_API_KEY, npm run dev, then curl localhost:3000/health.

Live demo: https://coach-api-eight.vercel.app
