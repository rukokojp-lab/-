import type { UnifiedBotSettings, RateLimitTier } from "./unified-settings.ts";
import { 
  UNIFIED_DEFAULT_SETTINGS, 
  THINKING_MODES, 
  OPERATION_MODES, 
  ANTHROPIC_RATE_LIMITS 
} from "./unified-settings.ts";
import { CLAUDE_MODELS } from "../claude/enhanced-client.ts";

export interface UnifiedSettingsHandlerDeps {
  settings: UnifiedBotSettings;
  updateSettings: (newSettings: Partial<UnifiedBotSettings>) => void;
  crashHandler: any;
}

// Todo item interface
export interface TodoItem {
  id: string;
  content: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  completed: boolean;
  createdAt: Date;
  completedAt?: Date;
  estimatedTokens: number;
  rateLimitTier?: string;
}

// MCP Server configuration
export interface MCPServerConfig {
  name: string;
  url: string;
  type: 'local' | 'http' | 'websocket' | 'ssh';
  enabled: boolean;
  lastConnected?: Date;
  status: 'connected' | 'disconnected' | 'error' | 'unknown';
}

// In-memory stores (in production, these would be persisted)
let todos: TodoItem[] = [];
let mcpServers: MCPServerConfig[] = [];

export function createUnifiedSettingsHandlers(deps: UnifiedSettingsHandlerDeps) {
  const { settings, updateSettings, crashHandler } = deps;

  return {
    async onUnifiedSettings(ctx: any, category: string, action?: string, value?: string) {
      try {
        await ctx.deferReply();

        switch (category) {
          case 'show':
            await showAllSettings(ctx, settings);
            break;
            
          case 'bot':
            await handleBotSettings(ctx, settings, updateSettings, action, value);
            break;
            
          case 'claude':
            await handleClaudeSettings(ctx, settings, updateSettings, action, value);
            break;
            
          case 'modes':
            await handleModeSettings(ctx, settings, updateSettings, action, value);
            break;
            
          case 'output':
            await handleOutputSettings(ctx, settings, updateSettings, action, value);
            break;
            
          case 'proxy':
            await handleProxySettings(ctx, settings, updateSettings, action, value);
            break;
            
          case 'developer':
            await handleDeveloperSettings(ctx, settings, updateSettings, action, value);
            break;
            
          case 'reset':
            await handleResetSettings(ctx, settings, updateSettings, action);
            break;
            
          default:
            await ctx.editReply({
              embeds: [{
                color: 0xff0000,
                title: '❌ Invalid Category',
                description: `Unknown settings category: ${category}`,
                timestamp: true
              }]
            });
        }
      } catch (error) {
        await crashHandler.reportCrash('settings', error instanceof Error ? error : new Error(String(error)), 'unified-settings');
        throw error;
      }
    },

    async onTodos(
      ctx: any, 
      action: string, 
      content?: string, 
      priority?: string, 
      rateTier?: string
    ) {
      try {
        await ctx.deferReply();

        switch (action) {
          case 'list':
            await listTodos(ctx);
            break;
            
          case 'add':
            if (!content) {
              await ctx.editReply({
                content: 'Content is required for adding todos.',
                ephemeral: true
              });
              return;
            }
            await addTodo(ctx, content, priority as any, rateTier);
            break;
            
          case 'complete':
            if (!content) {
              await ctx.editReply({
                content: 'Todo ID is required for completion.',
                ephemeral: true
              });
              return;
            }
            await completeTodo(ctx, content);
            break;
            
          case 'generate':
            if (!content) {
              await ctx.editReply({
                content: 'File path is required for todo generation.',
                ephemeral: true
              });
              return;
            }
            await generateTodosFromCode(ctx, content, rateTier);
            break;
            
          case 'prioritize':
            await prioritizeTodos(ctx, rateTier);
            break;
            
          case 'rate-status':
            await showRateStatus(ctx, rateTier);
            break;
            
          default:
            await ctx.editReply({
              embeds: [{
                color: 0xff0000,
                title: '❌ Invalid Action',
                description: `Unknown todo action: ${action}`,
                timestamp: true
              }]
            });
        }
      } catch (error) {
        await crashHandler.reportCrash('todos', error instanceof Error ? error : new Error(String(error)), 'todos-command');
        throw error;
      }
    },

    async onMCP(
      ctx: any,
      action: string,
      serverName?: string,
      serverUrl?: string,
      serverType?: string
    ) {
      try {
        await ctx.deferReply();

        switch (action) {
          case 'list':
            await listMCPServers(ctx);
            break;
            
          case 'add':
            if (!serverName || !serverUrl) {
              await ctx.editReply({
                content: 'Server name and URL are required for adding MCP servers.',
                ephemeral: true
              });
              return;
            }
            await addMCPServer(ctx, serverName, serverUrl, serverType as any);
            break;
            
          case 'remove':
            if (!serverName) {
              await ctx.editReply({
                content: 'Server name is required for removal.',
                ephemeral: true
              });
              return;
            }
            await removeMCPServer(ctx, serverName);
            break;
            
          case 'test':
            if (!serverName) {
              await ctx.editReply({
                content: 'Server name is required for testing.',
                ephemeral: true
              });
              return;
            }
            await testMCPConnection(ctx, serverName);
            break;
            
          case 'status':
            await showMCPStatus(ctx);
            break;
            
          default:
            await ctx.editReply({
              embeds: [{
                color: 0xff0000,
                title: '❌ Invalid Action',
                description: `Unknown MCP action: ${action}`,
                timestamp: true
              }]
            });
        }
      } catch (error) {
        await crashHandler.reportCrash('mcp', error instanceof Error ? error : new Error(String(error)), 'mcp-command');
        throw error;
      }
    }
  };
}

// Helper functions for settings management
async function showAllSettings(ctx: any, settings: UnifiedBotSettings) {
  const fields = [
    {
      name: '🤖 Bot Settings',
      value: `Mentions: ${settings.mentionEnabled ? `Enabled (<@${settings.mentionUserId}>)` : 'Disabled'}`,
      inline: true
    },
    {
      name: '🧠 Claude Settings',
      value: `Model: ${settings.defaultModel}\nTemperature: ${settings.defaultTemperature}\nAuto Git Context: ${settings.autoIncludeGitContext ? 'On' : 'Off'}`,
      inline: true
    },
    {
      name: '⚙️ Mode Settings',
      value: `Thinking: ${THINKING_MODES[settings.thinkingMode].name}\nOperation: ${OPERATION_MODES[settings.operationMode].name}`,
      inline: true
    },
    {
      name: '🎨 Output Settings',
      value: `Code Highlighting: ${settings.codeHighlighting ? 'On' : 'Off'}\nMax Length: ${settings.maxOutputLength}\nTimestamp: ${settings.timestampFormat}`,
      inline: true
    },
    {
      name: '🌐 Proxy Settings',
      value: `Proxy: ${settings.proxyEnabled ? 'Enabled' : 'Disabled'}\nNo-Proxy Domains: ${settings.noProxyDomains.length}`,
      inline: true
    },
    {
      name: '🔧 Developer Settings',
      value: `Debug: ${settings.enableDebugMode ? 'On' : 'Off'}\nVerbose Errors: ${settings.verboseErrorReporting ? 'On' : 'Off'}\nMetrics: ${settings.enablePerformanceMetrics ? 'On' : 'Off'}`,
      inline: true
    }
  ];

  await ctx.editReply({
    embeds: [{
      color: 0x0099ff,
      title: '⚙️ All Bot Settings',
      description: 'Use `/settings category:[category] action:[action] value:[value]` to modify settings',
      fields,
      timestamp: true
    }]
  });
}

async function handleBotSettings(ctx: any, settings: UnifiedBotSettings, updateSettings: any, action?: string, value?: string) {
  if (!action) {
    await ctx.editReply({
      embeds: [{
        color: 0x0099ff,
        title: '🤖 Bot Settings',
        description: 'Available actions: `mention-on`, `mention-off`',
        fields: [
          {
            name: 'Current Settings',
            value: `Mentions: ${settings.mentionEnabled ? `Enabled (<@${settings.mentionUserId}>)` : 'Disabled'}`,
            inline: false
          }
        ],
        timestamp: true
      }]
    });
    return;
  }

  switch (action) {
    case 'mention-on':
      if (!value) {
        await ctx.editReply({
          content: 'User ID is required for mention-on. Usage: `/settings category:bot action:mention-on value:[user_id]`',
          ephemeral: true
        });
        return;
      }
      updateSettings({ mentionEnabled: true, mentionUserId: value });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Mentions Enabled',
          description: `Mentions enabled for <@${value}>`,
          timestamp: true
        }]
      });
      break;
      
    case 'mention-off':
      updateSettings({ mentionEnabled: false, mentionUserId: null });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Mentions Disabled',
          description: 'Mentions have been disabled',
          timestamp: true
        }]
      });
      break;
      
    default:
      await ctx.editReply({
        content: `Unknown bot action: ${action}. Available: mention-on, mention-off`,
        ephemeral: true
      });
  }
}

async function handleModeSettings(ctx: any, settings: UnifiedBotSettings, updateSettings: any, action?: string, value?: string) {
  if (!action) {
    const thinkingOptions = Object.entries(THINKING_MODES).map(([key, mode]) => 
      `• **${key}**: ${mode.name} - ${mode.description}`
    ).join('\n');
    
    const operationOptions = Object.entries(OPERATION_MODES).map(([key, mode]) => 
      `• **${key}**: ${mode.name} - ${mode.description} (${mode.riskLevel} risk)`
    ).join('\n');

    await ctx.editReply({
      embeds: [{
        color: 0x0099ff,
        title: '⚙️ Mode Settings',
        description: 'Available actions: `set-thinking`, `set-operation`',
        fields: [
          {
            name: 'Current Settings',
            value: `Thinking Mode: **${settings.thinkingMode}** (${THINKING_MODES[settings.thinkingMode].name})\nOperation Mode: **${settings.operationMode}** (${OPERATION_MODES[settings.operationMode].name})`,
            inline: false
          },
          {
            name: 'Thinking Mode Options',
            value: thinkingOptions,
            inline: false
          },
          {
            name: 'Operation Mode Options',
            value: operationOptions,
            inline: false
          }
        ],
        timestamp: true
      }]
    });
    return;
  }

  switch (action) {
    case 'set-thinking':
      if (!value || !(value in THINKING_MODES)) {
        const options = Object.keys(THINKING_MODES).join(', ');
        await ctx.editReply({
          content: `Invalid thinking mode. Available options: ${options}`,
          ephemeral: true
        });
        return;
      }
      updateSettings({ thinkingMode: value as keyof typeof THINKING_MODES });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Thinking Mode Updated',
          description: `Thinking mode set to: **${THINKING_MODES[value as keyof typeof THINKING_MODES].name}**`,
          fields: [{
            name: 'Description',
            value: THINKING_MODES[value as keyof typeof THINKING_MODES].description,
            inline: false
          }],
          timestamp: true
        }]
      });
      break;
      
    case 'set-operation':
      if (!value || !(value in OPERATION_MODES)) {
        const options = Object.keys(OPERATION_MODES).join(', ');
        await ctx.editReply({
          content: `Invalid operation mode. Available options: ${options}`,
          ephemeral: true
        });
        return;
      }
      
      const mode = OPERATION_MODES[value as keyof typeof OPERATION_MODES];
      const warningColor = mode.riskLevel === 'high' ? 0xff6600 : mode.riskLevel === 'medium' ? 0xffaa00 : 0x00ff00;
      
      updateSettings({ operationMode: value as keyof typeof OPERATION_MODES });
      await ctx.editReply({
        embeds: [{
          color: warningColor,
          title: '✅ Operation Mode Updated',
          description: `Operation mode set to: **${mode.name}**`,
          fields: [
            {
              name: 'Description',
              value: mode.description,
              inline: false
            },
            {
              name: 'Risk Level',
              value: `${mode.riskLevel.toUpperCase()}${mode.riskLevel === 'high' ? ' ⚠️' : ''}`,
              inline: true
            }
          ],
          timestamp: true
        }]
      });
      break;
      
    default:
      await ctx.editReply({
        content: `Unknown mode action: ${action}. Available: set-thinking, set-operation`,
        ephemeral: true
      });
  }
}

// Additional handler functions would continue here...
// For brevity, I'll implement the key functions and the rest can follow the same pattern

async function handleClaudeSettings(ctx: any, settings: UnifiedBotSettings, updateSettings: any, action?: string, value?: string) {
  // Implementation for Claude settings management
  if (!action) {
    await ctx.editReply({
      embeds: [{
        color: 0x0099ff,
        title: '🧠 Claude Settings',
        description: 'Available actions: `set-model`, `set-temperature`, `toggle-git-context`, `set-system-prompt`',
        fields: [{
          name: 'Current Settings',
          value: `Model: ${settings.defaultModel}\nTemperature: ${settings.defaultTemperature}\nMax Tokens: ${settings.defaultMaxTokens}\nAuto Git Context: ${settings.autoIncludeGitContext ? 'On' : 'Off'}\nAuto System Info: ${settings.autoIncludeSystemInfo ? 'On' : 'Off'}`,
          inline: false
        }],
        timestamp: true
      }]
    });
    return;
  }

  switch (action) {
    case 'set-model':
      if (!value || !(value in CLAUDE_MODELS)) {
        const availableModels = Object.entries(CLAUDE_MODELS).map(([key, model]) => 
          `• **${key}**: ${model.name}`
        ).join('\n');
        await ctx.editReply({
          embeds: [{
            color: 0xff6600,
            title: '❌ Invalid Model',
            description: 'Please specify a valid Claude model.',
            fields: [{
              name: 'Available Models',
              value: availableModels,
              inline: false
            }],
            timestamp: true
          }]
        });
        return;
      }
      
      updateSettings({ defaultModel: value });
      const modelInfo = CLAUDE_MODELS[value as keyof typeof CLAUDE_MODELS];
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Model Updated',
          description: `Default Claude model set to: **${modelInfo.name}**`,
          fields: [{
            name: 'Model Details',
            value: `${modelInfo.description}\nContext Window: ${modelInfo.contextWindow.toLocaleString()} tokens`,
            inline: false
          }],
          timestamp: true
        }]
      });
      break;
      
    case 'set-temperature':
      if (!value) {
        await ctx.editReply({
          content: 'Temperature value is required (0.0 - 1.0)',
          ephemeral: true
        });
        return;
      }
      
      const temp = parseFloat(value);
      if (isNaN(temp) || temp < 0 || temp > 1) {
        await ctx.editReply({
          content: 'Temperature must be a number between 0.0 and 1.0',
          ephemeral: true
        });
        return;
      }
      
      updateSettings({ defaultTemperature: temp });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Temperature Updated',
          description: `Default temperature set to: **${temp}**`,
          fields: [{
            name: 'Temperature Guide',
            value: '• 0.0 - 0.3: More focused, deterministic\n• 0.4 - 0.7: Balanced creativity\n• 0.8 - 1.0: More creative, varied',
            inline: false
          }],
          timestamp: true
        }]
      });
      break;
      
    case 'toggle-git-context':
      const newGitContext = !settings.autoIncludeGitContext;
      updateSettings({ autoIncludeGitContext: newGitContext });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Git Context Updated',
          description: `Auto-include Git context: **${newGitContext ? 'Enabled' : 'Disabled'}**`,
          timestamp: true
        }]
      });
      break;
      
    default:
      await ctx.editReply({
        content: `Unknown Claude action: ${action}. Available: set-model, set-temperature, toggle-git-context`,
        ephemeral: true
      });
  }
}

// Todo management functions
async function listTodos(ctx: any) {
  if (todos.length === 0) {
    await ctx.editReply({
      embeds: [{
        color: 0xffaa00,
        title: '📝 No Todos Found',
        description: 'No todos found. Use `/todos action:add content:[todo]` to create your first todo.',
        timestamp: true
      }]
    });
    return;
  }

  const activeTodos = todos.filter(t => !t.completed);
  const completedTodos = todos.filter(t => t.completed);
  
  const activeList = activeTodos.length > 0 ? 
    activeTodos.slice(0, 10).map(todo => 
      `• **${todo.priority.toUpperCase()}**: ${todo.content.substring(0, 100)}${todo.content.length > 100 ? '...' : ''} (\`${todo.id.substring(0, 8)}\`)`
    ).join('\n') : 'No active todos';
    
  const fields = [{
    name: `📋 Active Todos (${activeTodos.length})`,
    value: activeList,
    inline: false
  }];
  
  if (completedTodos.length > 0) {
    const recentCompleted = completedTodos.slice(-5).map(todo => 
      `• ~~${todo.content.substring(0, 80)}~~`
    ).join('\n');
    
    fields.push({
      name: `✅ Recently Completed (${completedTodos.length} total)`,
      value: recentCompleted,
      inline: false
    });
  }

  await ctx.editReply({
    embeds: [{
      color: 0x0099ff,
      title: '📝 Development Todos',
      fields,
      footer: {
        text: 'Use /todos action:complete content:[todo_id] to mark as complete'
      },
      timestamp: true
    }]
  });
}

async function addTodo(ctx: any, content: string, priority: 'low' | 'medium' | 'high' | 'critical' = 'medium', rateTier?: string) {
  const todo: TodoItem = {
    id: generateTodoId(),
    content,
    priority,
    completed: false,
    createdAt: new Date(),
    estimatedTokens: estimateTokens(content),
    rateLimitTier: rateTier
  };
  
  todos.push(todo);
  
  const priorityColors = {
    low: 0x808080,
    medium: 0x0099ff,
    high: 0xff9900,
    critical: 0xff0000
  };

  await ctx.editReply({
    embeds: [{
      color: priorityColors[priority],
      title: '✅ Todo Added',
      fields: [
        { name: 'Content', value: content, inline: false },
        { name: 'Priority', value: priority.toUpperCase(), inline: true },
        { name: 'ID', value: `\`${todo.id.substring(0, 8)}\``, inline: true },
        { name: 'Estimated Tokens', value: todo.estimatedTokens.toString(), inline: true }
      ],
      timestamp: true
    }]
  });
}

async function completeTodo(ctx: any, todoId: string) {
  const todo = todos.find(t => t.id.startsWith(todoId) && !t.completed);
  
  if (!todo) {
    await ctx.editReply({
      embeds: [{
        color: 0xff0000,
        title: '❌ Todo Not Found',
        description: `No active todo found with ID starting with: ${todoId}`,
        timestamp: true
      }]
    });
    return;
  }
  
  todo.completed = true;
  todo.completedAt = new Date();
  
  await ctx.editReply({
    embeds: [{
      color: 0x00ff00,
      title: '✅ Todo Completed',
      fields: [
        { name: 'Completed Todo', value: todo.content, inline: false },
        { name: 'Priority', value: todo.priority.toUpperCase(), inline: true },
        { name: 'Duration', value: formatDuration(Date.now() - todo.createdAt.getTime()), inline: true }
      ],
      timestamp: true
    }]
  });
}

async function showRateStatus(ctx: any, rateTier?: string) {
  const tier = rateTier || 'basic';
  const limits = ANTHROPIC_RATE_LIMITS[tier];
  
  if (!limits) {
    await ctx.editReply({
      content: 'Invalid rate tier specified.',
      ephemeral: true
    });
    return;
  }
  
  // Calculate current usage (mock data for now)
  const totalTokens = todos.reduce((sum, todo) => sum + todo.estimatedTokens, 0);
  const usagePercentage = Math.min((totalTokens / limits.tokensPerDay) * 100, 100);
  
  const statusColor = usagePercentage > 80 ? 0xff0000 : usagePercentage > 60 ? 0xff9900 : 0x00ff00;
  
  await ctx.editReply({
    embeds: [{
      color: statusColor,
      title: '📊 API Rate Limit Status',
      fields: [
        { name: 'Current Tier', value: limits.name, inline: true },
        { name: 'Daily Usage', value: `${totalTokens.toLocaleString()} / ${limits.tokensPerDay.toLocaleString()} tokens`, inline: true },
        { name: 'Usage %', value: `${usagePercentage.toFixed(1)}%`, inline: true },
        { name: 'Per Minute Limit', value: `${limits.tokensPerMinute.toLocaleString()} tokens`, inline: true },
        { name: 'Per Hour Limit', value: `${limits.tokensPerHour.toLocaleString()} tokens`, inline: true },
        { name: 'Tier Description', value: limits.description, inline: false }
      ],
      timestamp: true
    }]
  });
}

// MCP management functions
async function listMCPServers(ctx: any) {
  if (mcpServers.length === 0) {
    await ctx.editReply({
      embeds: [{
        color: 0xffaa00,
        title: '🔌 No MCP Servers',
        description: 'No MCP servers configured. Use `/mcp action:add` to add your first server.',
        timestamp: true
      }]
    });
    return;
  }
  
  const serverList = mcpServers.map(server => {
    const statusEmoji = server.status === 'connected' ? '🟢' : 
                       server.status === 'error' ? '🔴' : 
                       server.status === 'disconnected' ? '🟡' : '⚫';
    return `${statusEmoji} **${server.name}** (${server.type})\n   \`${server.url}\``;
  }).join('\n\n');
  
  await ctx.editReply({
    embeds: [{
      color: 0x0099ff,
      title: '🔌 MCP Servers',
      description: serverList,
      footer: {
        text: `${mcpServers.length} server(s) configured`
      },
      timestamp: true
    }]
  });
}

async function addMCPServer(ctx: any, name: string, url: string, type: 'local' | 'http' | 'websocket' | 'ssh' = 'http') {
  // Check if server name already exists
  if (mcpServers.find(s => s.name === name)) {
    await ctx.editReply({
      embeds: [{
        color: 0xff0000,
        title: '❌ Server Exists',
        description: `MCP server with name "${name}" already exists.`,
        timestamp: true
      }]
    });
    return;
  }
  
  const server: MCPServerConfig = {
    name,
    url,
    type,
    enabled: true,
    status: 'unknown'
  };
  
  mcpServers.push(server);
  
  await ctx.editReply({
    embeds: [{
      color: 0x00ff00,
      title: '✅ MCP Server Added',
      fields: [
        { name: 'Server Name', value: name, inline: true },
        { name: 'Type', value: type, inline: true },
        { name: 'URL', value: `\`${url}\``, inline: false }
      ],
      footer: {
        text: 'Use /mcp action:test to test the connection'
      },
      timestamp: true
    }]
  });
}

// Utility functions
function generateTodoId(): string {
  return `todo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function estimateTokens(text: string): number {
  // Rough estimation: ~4 characters per token
  return Math.ceil(text.length / 4);
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

// Output settings management
async function handleOutputSettings(ctx: any, settings: UnifiedBotSettings, updateSettings: any, action?: string, value?: string) {
  if (!action) {
    await ctx.editReply({
      embeds: [{
        color: 0x0099ff,
        title: '🎨 Output Settings',
        description: 'Available actions: `toggle-highlighting`, `toggle-paging`, `set-max-length`, `set-timestamp`',
        fields: [{
          name: 'Current Settings',
          value: `Code Highlighting: ${settings.codeHighlighting ? 'On' : 'Off'}\nAuto-Page Long Output: ${settings.autoPageLongOutput ? 'On' : 'Off'}\nMax Output Length: ${settings.maxOutputLength}\nTimestamp Format: ${settings.timestampFormat}`,
          inline: false
        }],
        timestamp: true
      }]
    });
    return;
  }

  switch (action) {
    case 'toggle-highlighting': {
      const next = !settings.codeHighlighting;
      updateSettings({ codeHighlighting: next });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Code Highlighting Updated',
          description: `Code highlighting: **${next ? 'Enabled' : 'Disabled'}**`,
          timestamp: true
        }]
      });
      break;
    }

    case 'toggle-paging': {
      const next = !settings.autoPageLongOutput;
      updateSettings({ autoPageLongOutput: next });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Auto-Paging Updated',
          description: `Auto-page long output: **${next ? 'Enabled' : 'Disabled'}**`,
          timestamp: true
        }]
      });
      break;
    }

    case 'set-max-length': {
      const length = parseInt(value || '', 10);
      if (isNaN(length) || length < 100 || length > 100000) {
        await ctx.editReply({
          content: 'Max output length must be a number between 100 and 100000.',
          ephemeral: true
        });
        return;
      }
      updateSettings({ maxOutputLength: length });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Max Output Length Updated',
          description: `Max output length set to: **${length}** characters`,
          timestamp: true
        }]
      });
      break;
    }

    case 'set-timestamp': {
      const validFormats = ['relative', 'absolute', 'both'];
      if (!value || !validFormats.includes(value)) {
        await ctx.editReply({
          content: `Invalid timestamp format. Available options: ${validFormats.join(', ')}`,
          ephemeral: true
        });
        return;
      }
      updateSettings({ timestampFormat: value as 'relative' | 'absolute' | 'both' });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Timestamp Format Updated',
          description: `Timestamp format set to: **${value}**`,
          timestamp: true
        }]
      });
      break;
    }

    default:
      await ctx.editReply({
        content: `Unknown output action: ${action}. Available: toggle-highlighting, toggle-paging, set-max-length, set-timestamp`,
        ephemeral: true
      });
  }
}

// Proxy settings management
async function handleProxySettings(ctx: any, settings: UnifiedBotSettings, updateSettings: any, action?: string, value?: string) {
  if (!action) {
    await ctx.editReply({
      embeds: [{
        color: 0x0099ff,
        title: '🌐 Proxy Settings',
        description: 'Available actions: `enable`, `disable`, `set-url`, `add-no-proxy`, `remove-no-proxy`',
        fields: [{
          name: 'Current Settings',
          value: `Proxy: ${settings.proxyEnabled ? 'Enabled' : 'Disabled'}\nProxy URL: ${settings.proxyUrl || 'Not set'}\nNo-Proxy Domains: ${settings.noProxyDomains.length > 0 ? settings.noProxyDomains.join(', ') : 'None'}`,
          inline: false
        }],
        timestamp: true
      }]
    });
    return;
  }

  switch (action) {
    case 'enable': {
      const url = value || settings.proxyUrl;
      if (!url) {
        await ctx.editReply({
          content: 'A proxy URL is required to enable the proxy. Usage: `/settings category:proxy action:enable value:http://host:port`',
          ephemeral: true
        });
        return;
      }
      updateSettings({ proxyEnabled: true, proxyUrl: url });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Proxy Enabled',
          description: `Proxy enabled with URL: \`${url}\``,
          timestamp: true
        }]
      });
      break;
    }

    case 'disable': {
      updateSettings({ proxyEnabled: false });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Proxy Disabled',
          description: 'Proxy has been disabled.',
          timestamp: true
        }]
      });
      break;
    }

    case 'set-url': {
      if (!value) {
        await ctx.editReply({
          content: 'A proxy URL value is required. Usage: `/settings category:proxy action:set-url value:http://host:port`',
          ephemeral: true
        });
        return;
      }
      updateSettings({ proxyUrl: value });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Proxy URL Updated',
          description: `Proxy URL set to: \`${value}\``,
          timestamp: true
        }]
      });
      break;
    }

    case 'add-no-proxy': {
      if (!value) {
        await ctx.editReply({
          content: 'A domain is required. Usage: `/settings category:proxy action:add-no-proxy value:example.com`',
          ephemeral: true
        });
        return;
      }
      if (settings.noProxyDomains.includes(value)) {
        await ctx.editReply({
          content: `Domain "${value}" is already in the no-proxy list.`,
          ephemeral: true
        });
        return;
      }
      updateSettings({ noProxyDomains: [...settings.noProxyDomains, value] });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ No-Proxy Domain Added',
          description: `Added \`${value}\` to the no-proxy list.`,
          timestamp: true
        }]
      });
      break;
    }

    case 'remove-no-proxy': {
      if (!value || !settings.noProxyDomains.includes(value)) {
        await ctx.editReply({
          content: `Domain "${value}" is not in the no-proxy list.`,
          ephemeral: true
        });
        return;
      }
      updateSettings({ noProxyDomains: settings.noProxyDomains.filter(d => d !== value) });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ No-Proxy Domain Removed',
          description: `Removed \`${value}\` from the no-proxy list.`,
          timestamp: true
        }]
      });
      break;
    }

    default:
      await ctx.editReply({
        content: `Unknown proxy action: ${action}. Available: enable, disable, set-url, add-no-proxy, remove-no-proxy`,
        ephemeral: true
      });
  }
}

// Developer settings management
async function handleDeveloperSettings(ctx: any, settings: UnifiedBotSettings, updateSettings: any, action?: string, value?: string) {
  if (!action) {
    await ctx.editReply({
      embeds: [{
        color: 0x0099ff,
        title: '🔧 Developer Settings',
        description: 'Available actions: `toggle-debug`, `toggle-verbose`, `toggle-metrics`',
        fields: [{
          name: 'Current Settings',
          value: `Debug Mode: ${settings.enableDebugMode ? 'On' : 'Off'}\nVerbose Errors: ${settings.verboseErrorReporting ? 'On' : 'Off'}\nPerformance Metrics: ${settings.enablePerformanceMetrics ? 'On' : 'Off'}`,
          inline: false
        }],
        timestamp: true
      }]
    });
    return;
  }

  switch (action) {
    case 'toggle-debug': {
      const next = !settings.enableDebugMode;
      updateSettings({ enableDebugMode: next });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Debug Mode Updated',
          description: `Debug mode: **${next ? 'Enabled' : 'Disabled'}**`,
          timestamp: true
        }]
      });
      break;
    }

    case 'toggle-verbose': {
      const next = !settings.verboseErrorReporting;
      updateSettings({ verboseErrorReporting: next });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Verbose Error Reporting Updated',
          description: `Verbose error reporting: **${next ? 'Enabled' : 'Disabled'}**`,
          timestamp: true
        }]
      });
      break;
    }

    case 'toggle-metrics': {
      const next = !settings.enablePerformanceMetrics;
      updateSettings({ enablePerformanceMetrics: next });
      await ctx.editReply({
        embeds: [{
          color: 0x00ff00,
          title: '✅ Performance Metrics Updated',
          description: `Performance metrics: **${next ? 'Enabled' : 'Disabled'}**`,
          timestamp: true
        }]
      });
      break;
    }

    default:
      await ctx.editReply({
        content: `Unknown developer action: ${action}. Available: toggle-debug, toggle-verbose, toggle-metrics`,
        ephemeral: true
      });
  }
}

// Reset all settings to defaults
async function handleResetSettings(ctx: any, settings: UnifiedBotSettings, updateSettings: any, action?: string) {
  if (action !== 'confirm') {
    await ctx.editReply({
      embeds: [{
        color: 0xff6600,
        title: '⚠️ Reset All Settings',
        description: 'This will reset **all** bot settings to their default values. This action cannot be undone.',
        fields: [{
          name: 'To Confirm',
          value: 'Run `/settings category:reset action:confirm` to proceed.',
          inline: false
        }],
        timestamp: true
      }]
    });
    return;
  }

  updateSettings({ ...UNIFIED_DEFAULT_SETTINGS });
  await ctx.editReply({
    embeds: [{
      color: 0x00ff00,
      title: '✅ Settings Reset',
      description: 'All bot settings have been reset to their default values.',
      timestamp: true
    }]
  });
}

// Generate todos by scanning a code file for TODO/FIXME-style comments
async function generateTodosFromCode(ctx: any, filePath: string, rateTier?: string) {
  let fileContent: string;
  try {
    fileContent = await Deno.readTextFile(filePath);
  } catch (error) {
    await ctx.editReply({
      embeds: [{
        color: 0xff0000,
        title: '❌ Cannot Read File',
        description: `Failed to read file: \`${filePath}\``,
        fields: [{
          name: 'Error',
          value: `\`${(error instanceof Error ? error.message : String(error)).substring(0, 500)}\``,
          inline: false
        }],
        timestamp: true
      }]
    });
    return;
  }

  // Match TODO / FIXME / HACK / XXX / BUG markers in comments
  const markerRegex = /(?:\/\/|#|\/\*|\*)\s*(TODO|FIXME|HACK|XXX|BUG)\b[:\-\s]*(.*)/gi;
  const lines = fileContent.split('\n');
  const generated: TodoItem[] = [];

  const priorityForMarker: Record<string, 'low' | 'medium' | 'high' | 'critical'> = {
    TODO: 'medium',
    FIXME: 'high',
    BUG: 'critical',
    HACK: 'high',
    XXX: 'low'
  };

  lines.forEach((line, index) => {
    markerRegex.lastIndex = 0;
    const match = markerRegex.exec(line);
    if (match) {
      const marker = match[1].toUpperCase();
      const text = (match[2] || '').trim() || `${marker} marker`;
      const content = `[${marker}] ${text} (${filePath}:${index + 1})`;
      const todo: TodoItem = {
        id: generateTodoId(),
        content,
        priority: priorityForMarker[marker] || 'medium',
        completed: false,
        createdAt: new Date(),
        estimatedTokens: estimateTokens(content),
        rateLimitTier: rateTier
      };
      todos.push(todo);
      generated.push(todo);
    }
  });

  if (generated.length === 0) {
    await ctx.editReply({
      embeds: [{
        color: 0xffaa00,
        title: '🔄 No Todos Generated',
        description: `No TODO/FIXME/HACK/XXX/BUG markers found in \`${filePath}\`.`,
        timestamp: true
      }]
    });
    return;
  }

  const preview = generated.slice(0, 10).map(todo =>
    `• **${todo.priority.toUpperCase()}**: ${todo.content.substring(0, 100)}${todo.content.length > 100 ? '...' : ''}`
  ).join('\n');

  await ctx.editReply({
    embeds: [{
      color: 0x00ff00,
      title: '✅ Todos Generated',
      description: `Generated **${generated.length}** todo(s) from \`${filePath}\`.`,
      fields: [{
        name: 'Preview',
        value: preview,
        inline: false
      }],
      footer: {
        text: 'Use /todos action:list to see all todos'
      },
      timestamp: true
    }]
  });
}

// Sort the active todos by priority (critical → low) and display them
async function prioritizeTodos(ctx: any, rateTier?: string) {
  const activeTodos = todos.filter(t => !t.completed);

  if (activeTodos.length === 0) {
    await ctx.editReply({
      embeds: [{
        color: 0xffaa00,
        title: '📊 No Todos to Prioritize',
        description: 'There are no active todos to prioritize.',
        timestamp: true
      }]
    });
    return;
  }

  const priorityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

  // Re-order the in-memory store so active todos are sorted by priority,
  // keeping completed todos afterwards.
  const completedTodos = todos.filter(t => t.completed);
  activeTodos.sort((a, b) =>
    (priorityOrder[a.priority] - priorityOrder[b.priority]) ||
    (a.createdAt.getTime() - b.createdAt.getTime())
  );
  todos = [...activeTodos, ...completedTodos];

  const prioritizedList = activeTodos.slice(0, 15).map((todo, i) =>
    `${i + 1}. **${todo.priority.toUpperCase()}** — ${todo.content.substring(0, 90)}${todo.content.length > 90 ? '...' : ''} (\`${todo.id.substring(0, 8)}\`)`
  ).join('\n');

  const counts = {
    critical: activeTodos.filter(t => t.priority === 'critical').length,
    high: activeTodos.filter(t => t.priority === 'high').length,
    medium: activeTodos.filter(t => t.priority === 'medium').length,
    low: activeTodos.filter(t => t.priority === 'low').length
  };

  await ctx.editReply({
    embeds: [{
      color: 0x0099ff,
      title: '📊 Prioritized Todos',
      description: prioritizedList,
      fields: [{
        name: 'Breakdown',
        value: `🔴 Critical: ${counts.critical} • 🟠 High: ${counts.high} • 🔵 Medium: ${counts.medium} • ⚪ Low: ${counts.low}`,
        inline: false
      }],
      timestamp: true
    }]
  });
}

// Remove an MCP server by name
async function removeMCPServer(ctx: any, serverName: string) {
  const index = mcpServers.findIndex(s => s.name === serverName);

  if (index === -1) {
    await ctx.editReply({
      embeds: [{
        color: 0xff0000,
        title: '❌ Server Not Found',
        description: `No MCP server found with name: \`${serverName}\``,
        timestamp: true
      }]
    });
    return;
  }

  mcpServers.splice(index, 1);

  await ctx.editReply({
    embeds: [{
      color: 0x00ff00,
      title: '🗑️ MCP Server Removed',
      description: `MCP server \`${serverName}\` has been removed.`,
      footer: {
        text: `${mcpServers.length} server(s) remaining`
      },
      timestamp: true
    }]
  });
}

// Test connectivity to a configured MCP server
async function testMCPConnection(ctx: any, serverName: string) {
  const server = mcpServers.find(s => s.name === serverName);

  if (!server) {
    await ctx.editReply({
      embeds: [{
        color: 0xff0000,
        title: '❌ Server Not Found',
        description: `No MCP server found with name: \`${serverName}\``,
        timestamp: true
      }]
    });
    return;
  }

  let success = false;
  let detail = '';

  try {
    switch (server.type) {
      case 'http': {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        try {
          const response = await fetch(server.url, { signal: controller.signal });
          success = response.ok || response.status < 500;
          detail = `HTTP ${response.status} ${response.statusText}`;
        } finally {
          clearTimeout(timeout);
        }
        break;
      }

      case 'websocket': {
        success = await new Promise<boolean>((resolve) => {
          try {
            const ws = new WebSocket(server.url);
            const timer = setTimeout(() => {
              try { ws.close(); } catch { /* ignore */ }
              resolve(false);
            }, 5000);
            ws.onopen = () => {
              clearTimeout(timer);
              try { ws.close(); } catch { /* ignore */ }
              resolve(true);
            };
            ws.onerror = () => {
              clearTimeout(timer);
              resolve(false);
            };
          } catch {
            resolve(false);
          }
        });
        detail = success ? 'WebSocket handshake succeeded' : 'WebSocket connection failed';
        break;
      }

      case 'local':
      case 'ssh':
      default: {
        // Local processes and SSH endpoints cannot be probed over the network
        // here; mark as unknown and report that a manual check is required.
        detail = `Connection testing is not automated for "${server.type}" servers.`;
        break;
      }
    }
  } catch (error) {
    success = false;
    detail = error instanceof Error ? error.message : String(error);
  }

  // Update stored status
  if (server.type === 'local' || server.type === 'ssh') {
    server.status = 'unknown';
  } else {
    server.status = success ? 'connected' : 'error';
    if (success) server.lastConnected = new Date();
  }

  const statusColor = server.status === 'connected' ? 0x00ff00 : server.status === 'error' ? 0xff0000 : 0xffaa00;
  const statusEmoji = server.status === 'connected' ? '🟢' : server.status === 'error' ? '🔴' : '⚫';

  await ctx.editReply({
    embeds: [{
      color: statusColor,
      title: `${statusEmoji} MCP Connection Test`,
      fields: [
        { name: 'Server', value: server.name, inline: true },
        { name: 'Type', value: server.type, inline: true },
        { name: 'Status', value: server.status, inline: true },
        { name: 'URL', value: `\`${server.url}\``, inline: false },
        { name: 'Detail', value: detail.substring(0, 1000) || 'No additional detail', inline: false }
      ],
      timestamp: true
    }]
  });
}

// Show an aggregate status overview of all MCP servers
async function showMCPStatus(ctx: any) {
  if (mcpServers.length === 0) {
    await ctx.editReply({
      embeds: [{
        color: 0xffaa00,
        title: '📊 MCP Status',
        description: 'No MCP servers configured. Use `/mcp action:add` to add one.',
        timestamp: true
      }]
    });
    return;
  }

  const counts = {
    connected: mcpServers.filter(s => s.status === 'connected').length,
    disconnected: mcpServers.filter(s => s.status === 'disconnected').length,
    error: mcpServers.filter(s => s.status === 'error').length,
    unknown: mcpServers.filter(s => s.status === 'unknown').length
  };

  const serverDetails = mcpServers.map(server => {
    const statusEmoji = server.status === 'connected' ? '🟢' :
                       server.status === 'error' ? '🔴' :
                       server.status === 'disconnected' ? '🟡' : '⚫';
    const lastConnected = server.lastConnected
      ? `last: ${formatDuration(Date.now() - server.lastConnected.getTime())} ago`
      : 'never connected';
    return `${statusEmoji} **${server.name}** (${server.type}) — ${server.status}, ${lastConnected}`;
  }).join('\n');

  await ctx.editReply({
    embeds: [{
      color: 0x0099ff,
      title: '📊 MCP Status Overview',
      description: serverDetails,
      fields: [{
        name: 'Summary',
        value: `🟢 Connected: ${counts.connected} • 🟡 Disconnected: ${counts.disconnected} • 🔴 Error: ${counts.error} • ⚫ Unknown: ${counts.unknown}`,
        inline: false
      }],
      footer: {
        text: `${mcpServers.length} server(s) total`
      },
      timestamp: true
    }]
  });
}