'use strict';

const { CLI, Command, ArgumentParser, Formatter } = require('./index');

describe('ArgumentParser', () => {
  const parser = new ArgumentParser();

  test('parse long options', () => {
    const result = parser.parse(['--name', 'test', '--verbose']);
    
    expect(result.options.name).toBe('test');
    expect(result.options.verbose).toBe(true);
  });

  test('parse long options with equals', () => {
    const result = parser.parse(['--port=8080', '--host=localhost']);
    
    expect(result.options.port).toBe(8080);
    expect(result.options.host).toBe('localhost');
  });

  test('parse short options', () => {
    const result = parser.parse(['-p', '3000', '-v']);
    
    expect(result.options.p).toBe(3000);
    expect(result.options.v).toBe(true);
  });

  test('parse multiple short flags', () => {
    const result = parser.parse(['-abc']);
    
    expect(result.options.a).toBe(true);
    expect(result.options.b).toBe(true);
    expect(result.options.c).toBe(true);
  });

  test('parse positional arguments', () => {
    const result = parser.parse(['create', 'myproject', '--name', 'test']);
    
    expect(result.positional).toEqual(['create', 'myproject']);
    expect(result.options.name).toBe('test');
  });

  test('convert to camelCase', () => {
    const result = parser.parse(['--my-option', 'value']);
    
    expect(result.options.myOption).toBe('value');
  });

  test('parse numbers', () => {
    const result = parser.parse(['--port', '8080', '--timeout', '30.5']);
    
    expect(result.options.port).toBe(8080);
    expect(result.options.timeout).toBe(30.5);
  });

  test('parse booleans', () => {
    const result = parser.parse(['--enabled', 'true', '--debug', 'false']);
    
    expect(result.options.enabled).toBe(true);
    expect(result.options.debug).toBe(false);
  });
});

describe('Command', () => {
  test('creates command', () => {
    const cmd = new Command('test', {
      description: 'Test command',
      action: () => {}
    });

    expect(cmd.name).toBe('test');
    expect(cmd.description).toBe('Test command');
  });

  test('executes action', async () => {
    let executed = false;
    
    const cmd = new Command('test', {
      action: () => { executed = true; }
    });

    await cmd.execute([], {});
    expect(executed).toBe(true);
  });

  test('adds subcommands', () => {
    const parent = new Command('parent');
    const child = new Command('child');

    parent.addSubcommand(child);

    expect(parent.subcommands.has('child')).toBe(true);
  });

  test('generates help', () => {
    const cmd = new Command('test', {
      description: 'Test command',
      options: [
        { name: 'verbose', short: 'v', description: 'Verbose output' }
      ]
    });

    const help = cmd.getHelp();

    expect(help).toContain('test');
    expect(help).toContain('Test command');
    expect(help).toContain('--verbose');
  });
});

describe('CLI', () => {
  test('creates CLI', () => {
    const cli = new CLI({
      name: 'test',
      version: '1.0.0'
    });

    expect(cli.name).toBe('test');
    expect(cli.version).toBe('1.0.0');
  });

  test('adds commands', () => {
    const cli = new CLI();
    
    cli.command('test', {
      action: () => {}
    });

    expect(cli.commands.has('test')).toBe(true);
  });

  test('command with aliases', () => {
    const cli = new CLI();
    
    cli.command('list', {
      aliases: ['ls'],
      action: () => {}
    });

    expect(cli.commands.has('list')).toBe(true);
    expect(cli.commands.has('ls')).toBe(true);
  });
});
