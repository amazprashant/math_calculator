// api/mcp.js
// Math Calculator MCP server — Vercel serverless function.
//
// Each HTTP request creates a fresh MCP server + transport, processes the
// JSON-RPC call, and returns. This stateless pattern is what Vercel needs
// (functions can't keep long-lived state between invocations).

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

// ---------- Build the MCP server (fresh per request) ----------
function buildServer() {
  const server = new McpServer({
    name: "math-calculator",
    version: "1.0.0",
  });

  // Addition
  server.tool(
    "add",
    "Add two numbers together. Returns a + b.",
    {
      a: z.number().describe("The first number"),
      b: z.number().describe("The second number"),
    },
    async ({ a, b }) => ({
      content: [{ type: "text", text: `${a} + ${b} = ${a + b}` }],
    })
  );

  // Subtraction
  server.tool(
    "subtract",
    "Subtract the second number from the first. Returns a - b.",
    {
      a: z.number().describe("The number to subtract from"),
      b: z.number().describe("The number to subtract"),
    },
    async ({ a, b }) => ({
      content: [{ type: "text", text: `${a} - ${b} = ${a - b}` }],
    })
  );

  // Multiplication
  server.tool(
    "multiply",
    "Multiply two numbers. Returns a * b.",
    {
      a: z.number().describe("The first factor"),
      b: z.number().describe("The second factor"),
    },
    async ({ a, b }) => ({
      content: [{ type: "text", text: `${a} × ${b} = ${a * b}` }],
    })
  );

  // Division (with divide-by-zero handling)
  server.tool(
    "divide",
    "Divide the first number by the second. Returns a / b. Errors if b is 0.",
    {
      a: z.number().describe("The dividend (numerator)"),
      b: z.number().describe("The divisor (denominator). Must not be zero."),
    },
    async ({ a, b }) => {
      if (b === 0) {
        return {
          content: [{ type: "text", text: "Error: Cannot divide by zero." }],
          isError: true,
        };
      }
      return {
        content: [{ type: "text", text: `${a} ÷ ${b} = ${a / b}` }],
      };
    }
  );

  // Power
  server.tool(
    "power",
    "Raise a base to the given exponent. Returns base ^ exponent.",
    {
      base: z.number().describe("The base number"),
      exponent: z.number().describe("The exponent to raise the base to"),
    },
    async ({ base, exponent }) => ({
      content: [
        { type: "text", text: `${base} ^ ${exponent} = ${Math.pow(base, exponent)}` },
      ],
    })
  );

  // Square root
  server.tool(
    "sqrt",
    "Take the square root of a number. Errors on negative numbers.",
    {
      n: z.number().describe("The number to take the square root of (must be ≥ 0)"),
    },
    async ({ n }) => {
      if (n < 0) {
        return {
          content: [
            { type: "text", text: "Error: Cannot take square root of a negative number." },
          ],
          isError: true,
        };
      }
      return {
        content: [{ type: "text", text: `√${n} = ${Math.sqrt(n)}` }],
      };
    }
  );

  return server;
}

// ---------- Vercel handler ----------
export default async function handler(req, res) {
  try {
    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // stateless mode — required for serverless
    });

    res.on("close", () => {
      transport.close();
      server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("MCP request failed:", err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
}
