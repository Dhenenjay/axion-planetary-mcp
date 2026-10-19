/**
 * Shared MCP server builder for Axion (AWS-native tools).
 * Used by both the stdio entry (src/index.ts) and the SSE server (src/mcp/server-sse.ts).
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { list, get } from './registry';

// Register all AWS-native tools (side-effect imports)
import './tools-aws';

export function createAxionServer(): Server {
  const server = new Server(
    {
      name: 'axion-mcp',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools: list() };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      const tool = get(name);
      const result = await tool.handler(args || {});
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              { error: error?.message || 'Unknown error', tool: name },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}
