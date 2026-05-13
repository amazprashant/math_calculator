// api/index.js — friendly landing page so a visitor to the root URL gets a real response.
export default function handler(req, res) {
  res.status(200).send(
    "Math Calculator MCP server is running.\n\n" +
    "MCP endpoint: /mcp\n" +
    "Add this URL as a Custom Connector in Claude."
  );
}
