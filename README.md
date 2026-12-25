# AIFY

A visual workflow builder. Connect triggers, AI models and apps on a canvas, run
the workflow in the background, and see what every node did.

**[Live demo](https://aify-seven.vercel.app)**

![A workflow on the AIFY canvas, with an If node that splits into a true and a false path](docs/editor.png)

## What it does

- **Canvas editor.** Add nodes, connect them, and see each one light up while it
  runs. Undo and redo, copy and paste, automatic layout, and shortcuts for all of
  them. Connections that would create a loop are refused.
- **24 nodes.**
  - Triggers: manual, schedule, webhook, Google Form, Stripe event
  - Flow: If, Switch, Wait, Run workflow (once, or for every item in a list)
  - Data: HTTP request, Set fields, Code, RSS feed
  - AI: an agent that picks its own tools, data extraction into typed fields, and
    prompts to OpenAI, Anthropic and Gemini
  - Apps: email, Slack, Discord, Telegram, GitHub issues, Notion pages
- **Failures you can handle.** Give any step an error output and continue there, or
  retry a failed run from the step that failed without repeating the earlier ones.
- **Variables.** A node can use the output of every node that leads to it, for
  example `{{order.httpResponse.data.total}}`, or `{{json order}}` for a whole
  object.
- **Version history.** Every save that changes something is a version you can go
  back to.
- **Templates, import and export.** Start from a ready-made workflow, or move one
  as a JSON file. Exports leave out credentials and webhook URLs.
- **Run history and insights.** What each node returned, how long it took and why it
  failed, plus success rate, slowest nodes and most frequent failures over time.

## How a run works

```mermaid
flowchart LR
    Trigger["Manual run, schedule or webhook"] -->|event| Inngest
    Inngest --> Plan["Plan: sort the nodes the trigger leads to"]
    Plan --> Node["Run every node that is ready, each as its own step"]
    Node -->|nodes that are now ready| Node
    Node --> DB[("PostgreSQL: run history")]
    Node -->|status| Canvas["Canvas in the browser"]
```

1. A trigger sends an event to [Inngest](https://www.inngest.com/), so the
   request returns right away and the work happens in the background.
2. [`graph.ts`](src/features/executions/engine/graph.ts) takes the nodes that
   the trigger leads to and sorts them topologically (Kahn's algorithm).
3. [`run-plan.ts`](src/features/executions/engine/run-plan.ts) starts each node as
   soon as the nodes before it have finished, so independent branches run at the
   same time. A node runs when at least one connection into it is live, which is
   what makes branches, and paths that join again, work.
4. Each node is its own Inngest step. In production a failed step is retried up
   to three times, and the nodes before it don't run again. Errors that a retry
   can't fix, such as a 404 or a missing setting, fail at once.
5. When a node still fails, the run continues on its error output if it has one.
   Otherwise the other branches finish first, and then the run is marked as failed.

A cron function checks every 15 minutes which
[schedules](src/features/triggers/lib/schedule.ts) are due in their own time
zone. Each run's event id contains its time slot, so a repeated check doesn't
start a workflow twice.

The engine doesn't depend on Inngest, the database or React. That keeps it
testable, and lets the demo on the landing page run on the real engine.

## Security

- **Credentials** are encrypted (AES-256-GCM) and never sent back to the
  browser.
- **Stripe webhooks** must carry a valid signature that is at most five minutes
  old. An event that Stripe delivers twice runs the workflow once.
- **Google Form and custom webhooks** need a token derived from the workflow
  with HMAC-SHA256. A token for one kind of trigger doesn't open the other.
- **HTTP requests** can't reach private network addresses (SSRF). The check
  runs when the socket opens, so redirects and DNS tricks don't get around it.
  Responses are limited to 1 MB and 30 seconds.
- **Code nodes** run in QuickJS, a separate JavaScript engine compiled to
  WebAssembly, inside a worker thread. The code can't reach the network, files or
  environment variables, and is stopped after one second or 32 MB.
- **Live statuses** go to a channel per workflow that only its owner can
  subscribe to.

## Built with

Next.js 15, React 19, TypeScript, tRPC, Prisma, PostgreSQL, Inngest, Better Auth,
React Flow, Motion, Tailwind CSS and shadcn/ui, the Vercel AI SDK, Vitest and
Biome. Sentry reports errors, and Polar provides optional billing.

## Run it locally

You need Node.js 20.19 or newer, and Docker for the database (or any PostgreSQL).

```bash
git clone https://github.com/Saurabh89580/AIFY.git
cd AIFY
npm install
cp .env.example .env        # then fill in BETTER_AUTH_SECRET and ENCRYPTION_KEY
docker compose up -d
npx prisma migrate deploy
npm run dev
```

In a second terminal, start the Inngest dev server:

```bash
npm run dev:inngest
```

Open [localhost:3000](http://localhost:3000). Inngest's own dashboard is on
[localhost:8288](http://localhost:8288). Every setting is explained in
[.env.example](.env.example).

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run lint` | Lint and formatting check |
| `npm run typecheck` | Type check |
| `npm run build` | Production build |

## Project structure

```
prisma/                  Database schema and migrations
src/app/                 Pages, and the tRPC, auth, Inngest and webhook routes
src/features/
  executions/engine/     Graph sorting, branching, templates, conditions
  executions/components/ One folder per action node, and the run history
  insights/              Run statistics
  templates/             Ready-made workflows
  triggers/              Trigger nodes
  editor/                Canvas
  workflows/             Workflow list, saving and validation
  credentials/           Encrypted API keys and signing secrets
  landing/               Landing page
src/inngest/             The background function that executes workflows
src/lib/                 Auth, encryption, webhook checks, safe HTTP requests
tests/                   Unit tests
```

To add a node: add its type to `prisma/schema.prisma`, describe it in
`node-catalog.ts`, then write its executor, dialog and canvas node. TypeScript
points out every place that is still missing.

## Deploy

Set the variables from `.env.example`, connect the app to Inngest, and run
`npx prisma migrate deploy` before a release that changes the schema.

## License

[MIT](LICENSE)
