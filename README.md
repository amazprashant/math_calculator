# Math Calculator MCP Connector — Vercel Deployment Guide

A Model Context Protocol (MCP) server that gives Claude six math tools (`add`, `subtract`, `multiply`, `divide`, `power`, `sqrt`), deployed on **Vercel** as a serverless function.

---

## Why this version is different from the Render/Express one

| Render/Express version            | Vercel version (this one)                    |
|-----------------------------------|----------------------------------------------|
| One long-running Node server      | Serverless function — runs per request       |
| `src/server.js`                   | `api/mcp.js`                                 |
| Listens on a port                 | No port — Vercel handles routing             |
| Keeps state in memory             | **Stateless** (no shared state allowed)      |

Don't mix the two — drop your old `src/server.js` and use this project's structure.

---

## File structure

```
math-calculator-mcp-vercel/
├── package.json        ← dependencies
├── vercel.json         ← Vercel config + URL rewrites
├── .gitignore
├── api/
│   ├── index.js        ← landing page at /
│   └── mcp.js          ← the MCP endpoint at /mcp
└── README.md
```

---

## Step 1 — Install Node.js 18+

```bash
node --version
```

If missing: <https://nodejs.org>

---

## Step 2 — Install the Vercel CLI

```bash
npm install -g vercel
```

Verify:

```bash
vercel --version
```

---

## Step 3 — Install project dependencies

In the project folder:

```bash
npm install
```

This installs only two packages:

| Package | Purpose |
|---|---|
| `@modelcontextprotocol/sdk` | Official MCP SDK |
| `zod` | Validates the inputs Claude sends |

> No `express` needed — Vercel provides the HTTP layer.

---

## Step 4 — Test locally (optional)

```bash
vercel dev
```

The first time it asks a few questions (link to project, etc.). Pick the defaults. Once it's running, your endpoint is `http://localhost:3000/mcp`.

You can test it with the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector
```

In the inspector:
1. **Transport**: Streamable HTTP
2. **URL**: `http://localhost:3000/mcp`
3. Click **Connect** → **List Tools** → you should see all 6 math tools.

---

## Step 5 — Deploy to Vercel

You have two ways. Pick **one**.

### Option A — Deploy via the Vercel CLI (fastest)

From the project folder:

```bash
vercel login         # opens browser, sign in
vercel               # first deploy (preview)
vercel --prod        # promote to production
```

After `vercel --prod` you'll see something like:

```
✅  Production: https://math-calculator-mcp.vercel.app
```

**Your MCP endpoint is `https://math-calculator-mcp.vercel.app/mcp`**.

### Option B — Deploy via GitHub (best for ongoing updates)

1. Push the project to a new GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<you>/math-calculator-mcp.git
   git push -u origin main
   ```
2. Go to <https://vercel.com> → **Add New** → **Project**
3. Import your GitHub repo
4. Leave all settings as default → **Deploy**
5. After ~30 seconds you'll get your URL: `https://<project>.vercel.app`
6. **Your MCP endpoint is `https://<project>.vercel.app/mcp`**

> Every `git push` to `main` from now on auto-deploys.

---

## Step 6 — Verify the deployment

Open your URL in a browser:

- `https://<your-project>.vercel.app/` → should print a friendly message
- `https://<your-project>.vercel.app/mcp` → will show an MCP error in a plain browser (that's correct — it expects an MCP client, not a browser GET)

Best verification: point the **MCP Inspector** at the live URL:

```bash
npx @modelcontextprotocol/inspector
```
- Transport: **Streamable HTTP**
- URL: `https://<your-project>.vercel.app/mcp`
- Connect → List Tools → call `add` with `{a: 5, b: 3}` → should return `5 + 3 = 8`.

---

## Step 7 — Add it to Claude

1. Open <https://claude.ai> in your browser
2. Click your profile → **Settings**
3. Sidebar → **Connectors**
4. Click **Add custom connector**
5. Fill in:
   - **Name**: `Math Calculator`
   - **Remote MCP server URL**: `https://<your-project>.vercel.app/mcp`
   - Leave OAuth settings empty
6. Click **Add**

---

## Step 8 — Use it

1. Start a new chat in Claude
2. Click the **+** button (lower-left) → **Connectors** → toggle **Math Calculator** on
3. Try:

> What's 247 × 89?
>
> Take 1024, divide by 32, then square-root the result.
>
> Compute 2 to the power of 16.

Claude will call the tools on your Vercel function and show the results.

---

## Adding more operations

Open `api/mcp.js`, find the `buildServer()` function, and copy any `server.tool(...)` block. Example — modulo:

```js
server.tool(
  "modulo",
  "Return the remainder of a divided by b.",
  {
    a: z.number().describe("The dividend"),
    b: z.number().describe("The divisor"),
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: `${a} mod ${b} = ${a % b}` }],
  })
);
```

Then:

```bash
git add . && git commit -m "Add modulo" && git push       # if using Option B
# or
vercel --prod                                              # if using Option A
```

Claude will pick up the new tool automatically on the next chat.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `404 NOT_FOUND` when hitting `/mcp` | The `rewrites` in `vercel.json` must be present — that's what routes `/mcp` → `/api/mcp.js` |
| Inspector shows "no tools" | Confirm Transport is **Streamable HTTP** (not SSE) |
| Claude can't reach the server | URL must be public HTTPS and include the `/mcp` path |
| `Function execution exceeded` | A request took >60s — increase `maxDuration` in `vercel.json` (paid plans only) |
| Cold-start delay on first call | Normal on free tier — the function warms after the first hit |
| `Module not found` after deploy | Run `npm install` locally, commit `package-lock.json`, redeploy |

---

## Why stateless matters

Vercel serverless functions spin up per request and can't keep memory between invocations. That's why `api/mcp.js`:

- Builds a **fresh** `McpServer` instance on every call
- Uses `sessionIdGenerator: undefined` (stateless transport mode)
- Doesn't store anything in module-level variables

If you ever need persistence (rate limits, user sessions, history), use an external store: Vercel KV, Upstash Redis, or a database.

---

## What's next

- Add OAuth for per-user access
- Add more math tools (log, trig, statistics)
- Submit the connector to the [Anthropic Connector Directory](https://docs.claude.com/) once you're happy with it
