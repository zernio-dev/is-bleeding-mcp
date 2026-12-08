#!/usr/bin/env node
// Runs the stdio relay to the hosted server at https://is-bleeding.com/mcp. The published equivalent is `npx -y is-bleeding mcp`.
import { relayMcp } from './mcp-stdio.mjs';

await relayMcp({ userAgent: `is-bleeding-mcp node/${process.versions.node.split('.')[0]}` });
