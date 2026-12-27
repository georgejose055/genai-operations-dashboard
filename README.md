# GenAI Operations Dashboard

**AI observability and human-in-the-loop operations prototype**

[Open the dashboard](https://genai-operations-dashboard.vercel.app/)

A web application exploring how operational teams can review AI pipeline status, model-health indicators, datasets and human escalation in a single interface.

## Features

- Pipeline monitoring and model-health visualizations
- Streaming chat with uploaded dataset context
- Interactive CSV analysis and charts
- Human escalation interface

The monitoring figures are demonstration data, not measurements from a connected production system. Escalation is a prototype workflow and should be validated against an authorized test service before use with real customer data.

## Technology

Next.js 15 · React · TypeScript · Tailwind CSS · Recharts · Papa Parse · Groq SDK

## Run locally

Install Node.js and npm, then from the repository root:

```bash
npm ci
npm run dev
```

Open http://localhost:3000. To enable the server-side streaming chat, set `GROQ_API_KEY` in an untracked `.env.local` file. The dashboard can be explored without production telemetry. Never commit credentials or upload confidential datasets.

```bash
npm run build
```

## Project structure

- `app/` — Next.js pages and chat API
- `components/` — Dashboard, streaming chat, dataset analysis and escalation UI

**Status:** portfolio prototype, not a production monitoring service.
