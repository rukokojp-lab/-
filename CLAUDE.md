# CLAUDE.md - claude-code-discord

This document provides AI assistants with context about the claude-code-discord (Claudcord) codebase.

## Project Overview

A Deno-based Discord bot that bridges Claude Code CLI with Discord, allowing users to run Claude Code commands, git operations, shell commands, and system monitoring through Discord slash commands.

**Tech Stack:**
- **Runtime**: Deno (NOT Node.js)
- **Language**: TypeScript
- **Discord Library**: discord.js v14.14.1 (via npm: specifier)
- **Entry Point**: `index.ts`

## Quick Commands

```bash
# Run the bot
deno run --allow-all index.ts

# Run with watch mode (development)
deno run --allow-all index.ts --watch

# Run with notifications
deno run --allow-all index.ts --category myproject --user-id <DISCORD_USER_ID>
```

## Required Environment Variables

```bash
DISCORD_TOKEN=<bot-token>        # Required: Discord bot token
APPLICATION_ID=<app-id>          # Required: Discord application ID
CATEGORY_NAME=<category>         # Optional: Override category name
DEFAULT_MENTION_USER_ID=<id>     # Optional: User to ping on completion
```

## Architecture

### Directory Structure

```
/
├── index.ts              # Main entry point, bot initialization, command routing
├── agent/                # AI agent system (specialized assistants)
│   └── index.ts          # Agent definitions, session management
├── claude/               # Claude Code integration
│   ├── index.ts          # Module exports
│   ├── client.ts         # Claude CLI communication
│   ├── command.ts        # Core /claude commands
│   ├── enhanced-client.ts    # Enhanced features (models, sessions)
│   ├── enhanced-commands.ts  # Enhanced command definitions
│   ├── additional-commands.ts # Development tools (/explain, /debug, etc.)
│   ├── discord-sender.ts # Message formatting for Discord
│   ├── message-converter.ts  # Response parsing
│   └── types.ts          # Claude-specific types
├── discord/              # Discord bot infrastructure
│   ├── index.ts          # Module exports
│   ├── bot.ts            # Bot creation, event handling, channel management
│   ├── types.ts          # Core interfaces (BotConfig, InteractionContext, etc.)
│   ├── formatting.ts     # Output formatting utilities
│   ├── pagination.ts     # Paginated message handling
│   └── utils.ts          # Channel name sanitization, text splitting
├── git/                  # Git operations
│   ├── index.ts          # Module exports
│   ├── command.ts        # Git slash commands
│   ├── handler.ts        # Git info retrieval
│   ├── process-manager.ts # Worktree bot management
│   └── types.ts          # Git-related types
├── shell/                # Shell command execution
│   ├── index.ts          # Module exports
│   ├── command.ts        # Shell slash commands
│   ├── handler.ts        # ShellManager class
│   └── types.ts          # Shell-related types
├── settings/             # Bot configuration
│   ├── index.ts          # Module exports
│   ├── advanced-settings.ts  # Legacy settings
│   ├── unified-settings.ts   # New unified settings system
│   ├── handlers.ts       # Settings command handlers
│   └── unified-handlers.ts   # Unified settings handlers
├── system/               # System monitoring
│   ├── index.ts          # Module exports, createSystemHandlers
│   └── commands.ts       # System command definitions
├── process/              # Process management
│   ├── index.ts          # Module exports
│   └── crash-handler.ts  # Crash reporting, health monitoring
├── help/                 # Help system
│   ├── index.ts          # Module exports
│   └── commands.ts       # Help command, command documentation
├── util/                 # Utilities
│   ├── index.ts          # Module exports
│   ├── command.ts        # Utility commands (/status, /pwd, etc.)
│   ├── handler.ts        # Utility handlers
│   ├── platform.ts       # Cross-platform detection
│   ├── proxy.ts          # Proxy utilities
│   └── types.ts          # Utility types
└── tests/                # Test files
    ├── cross-platform-verification.ts
    ├── final-cleanup-verification.ts
    └── test-*.ts
```

### Key Patterns

#### 1. Module Pattern
Each feature module follows a consistent structure:
- `index.ts` - Re-exports public API
- `command.ts` - Slash command definitions (using discord.js SlashCommandBuilder)
- `handler.ts` - Business logic implementation
- `types.ts` - TypeScript interfaces

#### 2. Handler/Command Separation
Commands are defined separately from their handlers for clean architecture:
```typescript
// In command.ts
export const claudeCommands = [
  new SlashCommandBuilder()
    .setName('claude')
    .setDescription('...')
    // ...
];

// In handler.ts or command.ts
export function createClaudeHandlers(deps: ClaudeHandlerDeps) {
  return {
    async onClaude(ctx, prompt, sessionId) { /* ... */ }
  };
}
```

#### 3. Dependency Injection
Handlers receive dependencies through factory functions:
```typescript
interface HandlerDeps {
  workDir: string;
  crashHandler: any;
  // ... other dependencies
}

export function createHandlers(deps: HandlerDeps) {
  return { /* handler methods */ };
}
```

#### 4. InteractionContext Abstraction
Discord interactions are wrapped in a simplified context:
```typescript
interface InteractionContext {
  deferReply(): Promise<void>;
  editReply(content: MessageContent): Promise<void>;
  followUp(content: MessageContent): Promise<void>;
  reply(content: MessageContent): Promise<void>;
  update(content: MessageContent): Promise<void>;
  getString(name: string, required?: boolean): string | null;
  getInteger(name: string, required?: boolean): number | null;
  getBoolean(name: string, required?: boolean): boolean | null;
}
```

### Key Interfaces

```typescript
// Bot configuration
interface BotConfig {
  discordToken: string;
  applicationId: string;
  workDir: string;
  repoName: string;
  branchName: string;
  categoryName?: string;
  defaultMentionUserId?: string;
}

// Claude message types
interface ClaudeMessage {
  type: 'text' | 'tool_use' | 'tool_result' | 'thinking' | 'system' | 'other';
  content: string;
  metadata?: any;
}

// Discord embed structure
interface EmbedData {
  color?: number;
  title?: string;
  description?: string;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  footer?: { text: string };
  timestamp?: boolean;
}
```

## Commands Overview (48 Total)

### Core Claude (3)
- `/claude` - Send prompt to Claude Code
- `/continue` - Continue previous session
- `/claude-cancel` - Cancel running session

### Enhanced Claude (4)
- `/claude-enhanced` - Advanced prompting with model/template selection
- `/claude-models` - List available models
- `/claude-sessions` - Session management
- `/claude-context` - Context configuration

### Development Tools (7)
- `/claude-explain` - Explain code
- `/claude-debug` - Debug errors
- `/claude-optimize` - Optimize code
- `/claude-review` - Code review
- `/claude-generate` - Generate code
- `/claude-refactor` - Refactor code
- `/claude-learn` - Learn topics

### Settings (4)
- `/settings` - Unified settings (NEW)
- `/claude-settings` - Claude-specific settings
- `/output-settings` - Output formatting
- `/quick-model` - Quick model switching

### Git Operations (6)
- `/git` - Execute git commands
- `/worktree` - Create worktree + start bot
- `/worktree-list` - List worktrees
- `/worktree-remove` - Remove worktree
- `/worktree-bots` - List running worktree bots
- `/worktree-kill` - Kill worktree bot

### Shell Management (4)
- `/shell` - Execute shell commands
- `/shell-input` - Send input to running process
- `/shell-list` - List running processes
- `/shell-kill` - Kill process

### System Monitoring (10)
- `/system-info`, `/processes`, `/system-resources`, `/network-info`
- `/disk-usage`, `/env-vars`, `/system-logs`, `/port-scan`
- `/service-status`, `/uptime`

### Utilities (4)
- `/status` - Bot status
- `/pwd` - Working directory
- `/shutdown` - Stop bot
- `/help` - Command help

### Agent System (1)
- `/agent` - Specialized AI agents (7 types: code-reviewer, architect, debugger, security-expert, performance-optimizer, devops-engineer, general-assistant)

### Task Management (2)
- `/todos` - Task management with rate limit awareness
- `/mcp` - Model Context Protocol server management

## Code Conventions

### TypeScript
- Use explicit types for function parameters and return values
- Use interfaces over type aliases for object shapes
- Prefer async/await over raw promises
- Use `// deno-lint-ignore` for intentional lint suppressions

### Naming
- **Files**: kebab-case (`crash-handler.ts`)
- **Exports**: camelCase for functions (`createClaudeHandlers`), PascalCase for classes/types (`ShellManager`)
- **Commands**: Prefixed by feature (`claude-`, `shell-`, `worktree-`)

### Error Handling
- Use try/catch in handlers
- Report crashes via `crashHandler.reportCrash()`
- Provide user-friendly error messages via Discord embeds

### Discord Embeds
- Use color codes: `0x00ff00` (success), `0xff0000` (error), `0xffff00` (warning), `0x0099ff` (info)
- Always include `timestamp: true`
- Limit field count to 25 (Discord limit)
- Truncate long content (4000 char limit for embed description)

## Adding New Features

### Adding a New Command

1. Create command definition in appropriate module:
```typescript
export const myCommands = [
  new SlashCommandBuilder()
    .setName('my-command')
    .setDescription('Description here')
    .addStringOption(option =>
      option.setName('input')
        .setDescription('Input description')
        .setRequired(true))
];
```

2. Create handler:
```typescript
export function createMyHandlers(deps: MyHandlerDeps) {
  return {
    async onMyCommand(ctx: InteractionContext, input: string) {
      await ctx.deferReply();
      // ... logic
      await ctx.editReply({ embeds: [/* ... */] });
    }
  };
}
```

3. Register in `index.ts`:
```typescript
// Add to commands array
const dependencies: BotDependencies = {
  commands: [
    ...existingCommands,
    ...myCommands,  // Add here
  ],
  // ...
};

// Add to handlers Map
const handlers: CommandHandlers = new Map([
  // ...existing handlers
  ['my-command', {
    execute: async (ctx: InteractionContext) => {
      const input = ctx.getString('input', true)!;
      await myHandlers.onMyCommand(ctx, input);
    }
  }],
]);
```

### Adding a New Module

1. Create directory with standard files:
```
myfeature/
├── index.ts      # Export public API
├── command.ts    # Slash commands
├── handler.ts    # Business logic (optional)
└── types.ts      # Types (optional)
```

2. Export from `index.ts`:
```typescript
export { myCommands, createMyHandlers } from "./command.ts";
export type { MyHandlerDeps } from "./command.ts";
```

3. Import and integrate in main `index.ts`

## Cross-Platform Support

The codebase supports Windows, macOS, and Linux through platform detection in `util/platform.ts`:
- Uses platform-specific commands for system operations
- Handles signal differences (SIGINT, SIGTERM, SIGBREAK)
- Adapts process management per platform

## Important Notes

- **Deno Runtime**: This is NOT a Node.js project. Use `deno run` commands.
- **npm: specifier**: External packages use `npm:package@version` format.
- **No package.json**: Dependencies are imported directly in source files.
- **--allow-all**: Bot requires full permissions for system access.
- **Channel Management**: Bot auto-creates categories/channels based on git branch.
- **Session Management**: Claude sessions are tracked for continuation support.
- **Worktree Bots**: Each git worktree can run its own bot instance.
