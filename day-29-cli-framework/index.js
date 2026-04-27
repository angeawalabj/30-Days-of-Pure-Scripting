'use strict';

/**
 * ============================================================
 * DAY 29 — CLI Framework (Args Parser + Commands + Help)
 * ============================================================
 * Algorithme  : Command pattern + Args parsing
 * Complexité  : O(n) où n = nombre d'arguments
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Argument Parser ─────────────────────────────────────────

class ArgumentParser {
  constructor() {
    this.options = new Map();
    this.positional = [];
  }

  parse(args) {
    const result = {
      options: {},
      positional: [],
      unknown: []
    };

    for (let i = 0; i < args.length; i++) {
      const arg = args[i];

      // Long option: --name=value or --name value
      if (arg.startsWith('--')) {
        const name = arg.slice(2);
        const eqIndex = name.indexOf('=');

        if (eqIndex !== -1) {
          // --name=value
          const key = name.slice(0, eqIndex);
          const value = name.slice(eqIndex + 1);
          result.options[this._toCamelCase(key)] = this._parseValue(value);
        } else {
          // --name value or --flag
          const next = args[i + 1];
          
          if (next && !next.startsWith('-')) {
            result.options[this._toCamelCase(name)] = this._parseValue(next);
            i++;
          } else {
            // Boolean flag
            result.options[this._toCamelCase(name)] = true;
          }
        }
      }
      // Short option: -n value or -abc (multiple flags)
      else if (arg.startsWith('-') && arg.length > 1) {
        const flags = arg.slice(1);

        if (flags.length === 1) {
          // Single flag: -n value
          const next = args[i + 1];
          
          if (next && !next.startsWith('-')) {
            result.options[flags] = this._parseValue(next);
            i++;
          } else {
            result.options[flags] = true;
          }
        } else {
          // Multiple flags: -abc
          for (const flag of flags) {
            result.options[flag] = true;
          }
        }
      }
      // Positional argument
      else {
        result.positional.push(arg);
      }
    }

    return result;
  }

  _toCamelCase(str) {
    return str.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  _parseValue(value) {
    // Try to parse as number
    if (/^\d+$/.test(value)) return parseInt(value);
    if (/^\d+\.\d+$/.test(value)) return parseFloat(value);
    
    // Boolean
    if (value === 'true') return true;
    if (value === 'false') return false;
    
    // String
    return value;
  }
}

// ─── Command ─────────────────────────────────────────────────

class Command {
  constructor(name, config = {}) {
    this.name = name;
    this.description = config.description || '';
    this.options = config.options || [];
    this.action = config.action || (() => {});
    this.subcommands = new Map();
    this.aliases = config.aliases || [];
  }

  addSubcommand(command) {
    this.subcommands.set(command.name, command);
    
    // Add aliases
    for (const alias of command.aliases) {
      this.subcommands.set(alias, command);
    }
  }

  async execute(args, parsedArgs) {
    // Check for subcommand
    if (args.length > 0 && this.subcommands.has(args[0])) {
      const subcommand = this.subcommands.get(args[0]);
      return await subcommand.execute(args.slice(1), parsedArgs);
    }

    // Execute this command's action
    return await this.action(parsedArgs);
  }

  getHelp() {
    let help = '';

    if (this.description) {
      help += `\n${this.description}\n`;
    }

    // Usage
    help += `\nUsage: ${this.name}`;
    
    if (this.options.length > 0) {
      help += ' [options]';
    }
    
    if (this.subcommands.size > 0) {
      help += ' <command>';
    }

    // Options
    if (this.options.length > 0) {
      help += '\n\nOptions:';
      
      for (const option of this.options) {
        let optLine = '\n  ';
        
        if (option.short) {
          optLine += `-${option.short}, `;
        }
        
        optLine += `--${option.name}`;
        
        if (option.type && option.type !== 'boolean') {
          optLine += ` <${option.type}>`;
        }
        
        optLine = optLine.padEnd(30);
        optLine += option.description || '';
        
        if (option.default !== undefined) {
          optLine += ` (default: ${option.default})`;
        }
        
        help += optLine;
      }
    }

    // Subcommands
    if (this.subcommands.size > 0) {
      help += '\n\nCommands:';
      
      const seen = new Set();
      
      for (const [name, cmd] of this.subcommands) {
        if (seen.has(cmd)) continue;
        seen.add(cmd);
        
        let cmdLine = `\n  ${name.padEnd(20)}`;
        cmdLine += cmd.description || '';
        
        help += cmdLine;
      }
    }

    help += '\n';
    return help;
  }
}

// ─── CLI Application ─────────────────────────────────────────

class CLI {
  constructor(config = {}) {
    this.name = config.name || 'cli';
    this.version = config.version || '1.0.0';
    this.description = config.description || '';
    this.commands = new Map();
    this.parser = new ArgumentParser();
    this.defaultCommand = null;
  }

  command(name, config) {
    const cmd = new Command(name, config);
    this.commands.set(name, cmd);
    
    // Add aliases
    for (const alias of cmd.aliases) {
      this.commands.set(alias, cmd);
    }
    
    return cmd;
  }

  default(action) {
    this.defaultCommand = action;
  }

  async run(argv = process.argv.slice(2)) {
    // Parse arguments
    const parsed = this.parser.parse(argv);

    // Check for help flag
    if (parsed.options.help || parsed.options.h) {
      this.showHelp();
      return;
    }

    // Check for version flag
    if (parsed.options.version || parsed.options.v) {
      console.log(this.version);
      return;
    }

    // Get command name
    const commandName = parsed.positional[0];

    if (commandName && this.commands.has(commandName)) {
      const command = this.commands.get(commandName);
      const commandArgs = parsed.positional.slice(1);
      
      try {
        await command.execute(commandArgs, parsed);
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
      }
    } else if (this.defaultCommand) {
      try {
        await this.defaultCommand(parsed);
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
      }
    } else {
      this.showHelp();
    }
  }

  showHelp() {
    console.log(`\n${this.name} v${this.version}`);
    
    if (this.description) {
      console.log(`\n${this.description}`);
    }

    console.log(`\nUsage: ${this.name} [options] <command>`);

    console.log('\nOptions:');
    console.log('  -h, --help        Show help');
    console.log('  -v, --version     Show version');

    if (this.commands.size > 0) {
      console.log('\nCommands:');
      
      const seen = new Set();
      
      for (const [name, cmd] of this.commands) {
        if (seen.has(cmd)) continue;
        seen.add(cmd);
        
        let line = `  ${name.padEnd(20)}`;
        line += cmd.description || '';
        
        console.log(line);
      }

      console.log(`\nRun '${this.name} <command> --help' for more information on a command.`);
    }

    console.log('');
  }
}

// ─── Prompts (Interactive Input) ─────────────────────────────

class Prompt {
  static async question(query, defaultValue = '') {
    const readline = require('readline');
    
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    return new Promise((resolve) => {
      const promptText = defaultValue 
        ? `${query} (${defaultValue}): `
        : `${query}: `;

      rl.question(promptText, (answer) => {
        rl.close();
        resolve(answer.trim() || defaultValue);
      });
    });
  }

  static async confirm(query, defaultValue = false) {
    const defaultText = defaultValue ? 'Y/n' : 'y/N';
    const answer = await this.question(`${query} (${defaultText})`);
    
    if (!answer) return defaultValue;
    
    return answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes';
  }

  static async select(query, choices) {
    console.log(`\n${query}\n`);
    
    choices.forEach((choice, index) => {
      console.log(`  ${index + 1}) ${choice}`);
    });

    const answer = await this.question('\nSelect (1-' + choices.length + ')');
    const index = parseInt(answer) - 1;

    if (index >= 0 && index < choices.length) {
      return choices[index];
    }

    throw new Error('Invalid selection');
  }
}

// ─── Formatters ──────────────────────────────────────────────

class Formatter {
  static success(message) {
    console.log(`\x1b[32m✓\x1b[0m ${message}`);
  }

  static error(message) {
    console.log(`\x1b[31m✗\x1b[0m ${message}`);
  }

  static info(message) {
    console.log(`\x1b[36mℹ\x1b[0m ${message}`);
  }

  static warn(message) {
    console.log(`\x1b[33m⚠\x1b[0m ${message}`);
  }

  static bold(text) {
    return `\x1b[1m${text}\x1b[0m`;
  }

  static dim(text) {
    return `\x1b[2m${text}\x1b[0m`;
  }

  static table(data, headers) {
    if (data.length === 0) return;

    const columns = headers || Object.keys(data[0]);
    const widths = columns.map(col => {
      const values = data.map(row => String(row[col] || ''));
      return Math.max(col.length, ...values.map(v => v.length));
    });

    // Header
    let table = '\n';
    table += columns.map((col, i) => col.padEnd(widths[i])).join('  ');
    table += '\n';
    table += widths.map(w => '-'.repeat(w)).join('  ');
    table += '\n';

    // Rows
    for (const row of data) {
      table += columns.map((col, i) => String(row[col] || '').padEnd(widths[i])).join('  ');
      table += '\n';
    }

    console.log(table);
  }
}

// ─── Progress Spinner ────────────────────────────────────────

class Spinner {
  constructor(message = 'Loading...') {
    this.message = message;
    this.frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    this.frameIndex = 0;
    this.interval = null;
  }

  start() {
    this.interval = setInterval(() => {
      const frame = this.frames[this.frameIndex];
      process.stdout.write(`\r${frame} ${this.message}`);
      this.frameIndex = (this.frameIndex + 1) % this.frames.length;
    }, 80);
  }

  stop(message) {
    if (this.interval) {
      clearInterval(this.interval);
      process.stdout.write(`\r${message}\n`);
    }
  }

  succeed(message) {
    this.stop(`\x1b[32m✓\x1b[0m ${message || this.message}`);
  }

  fail(message) {
    this.stop(`\x1b[31m✗\x1b[0m ${message || this.message}`);
  }
}

// ─── CLI Demo ────────────────────────────────────────────────

async function runCLI() {
  const cli = new CLI({
    name: 'mycli',
    version: '1.0.0',
    description: 'Example CLI application'
  });

  // Create command
  cli.command('create', {
    description: 'Create a new project',
    options: [
      { name: 'name', short: 'n', type: 'string', description: 'Project name' },
      { name: 'template', short: 't', type: 'string', description: 'Template to use' }
    ],
    action: async (args) => {
      const name = args.options.name || await Prompt.question('Project name');
      const template = args.options.template || await Prompt.select(
        'Select template',
        ['react', 'vue', 'node', 'express']
      );

      const spinner = new Spinner(`Creating project ${name}...`);
      spinner.start();

      await new Promise(resolve => setTimeout(resolve, 2000));

      spinner.succeed(`Project ${name} created with ${template} template`);
    }
  });

  // List command
  cli.command('list', {
    description: 'List all projects',
    aliases: ['ls'],
    action: async () => {
      const projects = [
        { name: 'project-1', status: 'active', date: '2026-01-15' },
        { name: 'project-2', status: 'inactive', date: '2026-02-20' },
        { name: 'project-3', status: 'active', date: '2026-03-10' }
      ];

      Formatter.table(projects, ['name', 'status', 'date']);
    }
  });

  // Info command
  cli.command('info', {
    description: 'Show project information',
    action: async (args) => {
      const name = args.positional[0];
      
      if (!name) {
        Formatter.error('Project name required');
        return;
      }

      Formatter.info(`Project: ${Formatter.bold(name)}`);
      console.log(`Status: active`);
      console.log(`Created: 2026-01-15`);
    }
  });

  await cli.run();
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  CLI,
  Command,
  ArgumentParser,
  Prompt,
  Formatter,
  Spinner,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}
