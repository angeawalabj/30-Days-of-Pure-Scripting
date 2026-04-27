# 🖥️ Day 29 — CLI Framework

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 9/10

## 🎯 Problème

Créer un framework CLI production-ready avec :
- Argument parsing (options, flags, positional)
- Command pattern avec subcommands
- Help generation automatique
- Interactive prompts
- Formatage et styling
- Progress indicators

## ⚡ Fonctionnalités

### Argument Parsing
- ✅ **Long options** : --name value, --name=value
- ✅ **Short options** : -n value
- ✅ **Multiple flags** : -abc (equals -a -b -c)
- ✅ **Boolean flags** : --verbose
- ✅ **Positional args** : command arg1 arg2
- ✅ **Type conversion** : Auto-convert numbers, booleans
- ✅ **CamelCase conversion** : --my-option → myOption

### Command Management
- ✅ **Commands** : Separate command actions
- ✅ **Subcommands** : Nested commands (git commit, git push)
- ✅ **Aliases** : Command shortcuts (ls → list)
- ✅ **Help generation** : Auto-generated help text
- ✅ **Version flag** : -v, --version

### Interactive Features
- ✅ **Prompts** : question(), confirm(), select()
- ✅ **Spinner** : Loading indicators
- ✅ **Table formatting** : Display tabular data
- ✅ **Color output** : Success, error, info, warn

### Utilities
- ✅ **Formatter** : Color helpers (success, error, info)
- ✅ **Spinner** : Animated progress indicator
- ✅ **Table** : Pretty print tables
- ✅ **Bold/Dim** : Text styling

## 🚀 Usage

### Basic CLI

```javascript
const { CLI } = require('./index');

const cli = new CLI({
  name: 'mytool',
  version: '1.0.0',
  description: 'My awesome CLI tool'
});

cli.command('hello', {
  description: 'Say hello',
  options: [
    { name: 'name', short: 'n', type: 'string', description: 'Your name' }
  ],
  action: async (args) => {
    const name = args.options.name || 'World';
    console.log(`Hello, ${name}!`);
  }
});

cli.run();
```

```bash
$ node index.js hello --name Alice
Hello, Alice!

$ node index.js hello -n Bob
Hello, Bob!

$ node index.js hello
Hello, World!
```

### Commands with Options

```javascript
cli.command('create', {
  description: 'Create a new project',
  options: [
    {
      name: 'name',
      short: 'n',
      type: 'string',
      description: 'Project name',
      required: true
    },
    {
      name: 'template',
      short: 't',
      type: 'string',
      description: 'Template to use',
      default: 'basic'
    },
    {
      name: 'typescript',
      type: 'boolean',
      description: 'Use TypeScript'
    }
  ],
  action: async (args) => {
    const { name, template, typescript } = args.options;
    
    console.log(`Creating project: ${name}`);
    console.log(`Template: ${template}`);
    console.log(`TypeScript: ${typescript ? 'yes' : 'no'}`);
  }
});
```

```bash
$ node index.js create --name myapp --template react --typescript
Creating project: myapp
Template: react
TypeScript: yes
```

### Subcommands

```javascript
const gitCmd = cli.command('git', {
  description: 'Git-like commands'
});

gitCmd.addSubcommand(new Command('commit', {
  description: 'Commit changes',
  options: [
    { name: 'message', short: 'm', type: 'string', description: 'Commit message' }
  ],
  action: async (args) => {
    const message = args.options.message || 'No message';
    console.log(`Committing with message: ${message}`);
  }
}));

gitCmd.addSubcommand(new Command('push', {
  description: 'Push to remote',
  action: async () => {
    console.log('Pushing to origin...');
  }
}));
```

```bash
$ node index.js git commit -m "Initial commit"
Committing with message: Initial commit

$ node index.js git push
Pushing to origin...
```

### Command Aliases

```javascript
cli.command('list', {
  description: 'List all items',
  aliases: ['ls', 'l'],
  action: async () => {
    console.log('Listing items...');
  }
});
```

```bash
$ node index.js list
Listing items...

$ node index.js ls
Listing items...

$ node index.js l
Listing items...
```

### Interactive Prompts

```javascript
const { Prompt } = require('./index');

cli.command('init', {
  description: 'Initialize a new project',
  action: async () => {
    // Text input
    const name = await Prompt.question('Project name', 'my-project');
    
    // Confirmation
    const useTS = await Prompt.confirm('Use TypeScript?', false);
    
    // Selection
    const template = await Prompt.select('Choose template', [
      'react',
      'vue',
      'angular',
      'vanilla'
    ]);

    console.log(`Creating ${name} with ${template}${useTS ? ' (TypeScript)' : ''}`);
  }
});
```

```bash
$ node index.js init
Project name (my-project): awesome-app
Use TypeScript? (y/N): y
Choose template:
  1) react
  2) vue
  3) angular
  4) vanilla
Select (1-4): 1
Creating awesome-app with react (TypeScript)
```

### Progress Spinner

```javascript
const { Spinner } = require('./index');

cli.command('deploy', {
  description: 'Deploy application',
  action: async () => {
    const spinner = new Spinner('Deploying application...');
    spinner.start();

    // Simulate deployment
    await new Promise(resolve => setTimeout(resolve, 3000));

    spinner.succeed('Application deployed successfully!');
  }
});
```

```bash
$ node index.js deploy
⠋ Deploying application...
# After 3 seconds:
✓ Application deployed successfully!
```

### Table Formatting

```javascript
const { Formatter } = require('./index');

cli.command('status', {
  description: 'Show service status',
  action: async () => {
    const services = [
      { name: 'api', status: 'running', port: 3000 },
      { name: 'database', status: 'running', port: 5432 },
      { name: 'cache', status: 'stopped', port: 6379 }
    ];

    Formatter.table(services, ['name', 'status', 'port']);
  }
});
```

```bash
$ node index.js status

name      status   port
--------  -------  ----
api       running  3000
database  running  5432
cache     stopped  6379
```

### Color Formatting

```javascript
const { Formatter } = require('./index');

cli.command('check', {
  description: 'Run health checks',
  action: async () => {
    Formatter.success('Database connection OK');
    Formatter.info('Checking API endpoints...');
    Formatter.warn('High memory usage detected');
    Formatter.error('Redis connection failed');
    
    console.log(Formatter.bold('Summary:'));
    console.log(Formatter.dim('Last check: 2 minutes ago'));
  }
});
```

```bash
$ node index.js check
✓ Database connection OK
ℹ Checking API endpoints...
⚠ High memory usage detected
✗ Redis connection failed
Summary:
Last check: 2 minutes ago
```

### Help Generation

```javascript
// Automatic help for all commands
cli.command('deploy', {
  description: 'Deploy application to production',
  options: [
    { name: 'env', short: 'e', type: 'string', description: 'Environment', default: 'production' },
    { name: 'force', short: 'f', type: 'boolean', description: 'Force deployment' },
    { name: 'dry-run', type: 'boolean', description: 'Simulate deployment' }
  ],
  action: async (args) => {
    // Implementation
  }
});
```

```bash
$ node index.js deploy --help

Deploy application to production

Usage: deploy [options]

Options:
  -e, --env <string>        Environment (default: production)
  -f, --force               Force deployment
  --dry-run                 Simulate deployment
```

### Version Flag

```bash
$ node index.js --version
1.0.0

$ node index.js -v
1.0.0
```

### Complex Example

```javascript
const { CLI, Prompt, Spinner, Formatter } = require('./index');

const cli = new CLI({
  name: 'devtool',
  version: '2.0.0',
  description: 'Development tool CLI'
});

cli.command('new', {
  description: 'Create a new project',
  options: [
    { name: 'name', short: 'n', type: 'string', description: 'Project name' },
    { name: 'template', short: 't', type: 'string', description: 'Template' }
  ],
  action: async (args) => {
    // Interactive prompts if options not provided
    const name = args.options.name || await Prompt.question('Project name');
    const template = args.options.template || await Prompt.select(
      'Select template',
      ['react', 'vue', 'node', 'express']
    );

    Formatter.info(`Creating project: ${Formatter.bold(name)}`);

    const spinner = new Spinner('Installing dependencies...');
    spinner.start();

    await new Promise(resolve => setTimeout(resolve, 2000));

    spinner.succeed('Dependencies installed');

    Formatter.success(`Project ${name} created successfully!`);
    console.log(`\nNext steps:`);
    console.log(`  cd ${name}`);
    console.log(`  npm start`);
  }
});

cli.run();
```

## 📊 Output Examples

### Help Screen

```bash
$ node index.js --help

mycli v1.0.0

Example CLI application

Usage: mycli [options] <command>

Options:
  -h, --help        Show help
  -v, --version     Show version

Commands:
  create            Create a new project
  list              List all projects
  info              Show project information

Run 'mycli <command> --help' for more information on a command.
```

### Command Help

```bash
$ node index.js create --help

Create a new project

Usage: create [options]

Options:
  -n, --name <string>       Project name
  -t, --template <string>   Template to use
```

## 🎯 Architecture

```
CLI Framework
├── ArgumentParser
│   ├── parse(args) → { options, positional }
│   ├── _toCamelCase(str)
│   └── _parseValue(value)
├── Command
│   ├── name, description, aliases
│   ├── options[], subcommands
│   ├── action(args)
│   ├── execute(args)
│   ├── addSubcommand(cmd)
│   └── getHelp()
├── CLI
│   ├── name, version, description
│   ├── commands, parser
│   ├── command(name, config)
│   ├── default(action)
│   ├── run(argv)
│   └── showHelp()
├── Prompt
│   ├── question(query, default)
│   ├── confirm(query, default)
│   └── select(query, choices)
├── Formatter
│   ├── success/error/info/warn(msg)
│   ├── bold/dim(text)
│   └── table(data, headers)
└── Spinner
    ├── start()
    ├── stop()
    ├── succeed(msg)
    └── fail(msg)
```

## 📊 Algorithms

### Argument Parsing

```javascript
parse(args) {
  for (arg of args) {
    if (arg.startsWith('--')) {
      // Long option
      if (arg.contains('=')) {
        // --name=value
        [key, value] = split(arg, '=')
        options[key] = parseValue(value)
      } else {
        // --name value or --flag
        if (nextArg && !nextArg.startsWith('-')) {
          options[key] = parseValue(nextArg)
          i++
        } else {
          options[key] = true
        }
      }
    } else if (arg.startsWith('-')) {
      // Short option: -n or -abc
      if (arg.length === 2) {
        // -n value
        options[flag] = parseValue(nextArg)
      } else {
        // -abc → -a -b -c
        for (flag of arg.slice(1)) {
          options[flag] = true
        }
      }
    } else {
      // Positional
      positional.push(arg)
    }
  }
}
```

**Complexité** : O(n) où n = nombre d'arguments

## 📊 Performance

| Opération | Complexité | Notes |
|-----------|------------|-------|
| parse() | O(n) | n = args |
| execute() | O(1) | Command lookup |
| getHelp() | O(c + o) | c = commands, o = options |

**Benchmark** :
- Parse 100 args : ~1ms
- Command lookup : <1ms
- Help generation : ~5ms

## 🌟 Cas d'usage

### 1. Project Scaffolding CLI

```javascript
const cli = new CLI({ name: 'create-app', version: '1.0.0' });

cli.command('init', {
  description: 'Initialize a new project',
  action: async () => {
    const name = await Prompt.question('Project name');
    const framework = await Prompt.select('Framework', ['react', 'vue', 'angular']);
    
    const spinner = new Spinner('Creating project...');
    spinner.start();
    
    // Create project files
    await createProjectStructure(name, framework);
    
    spinner.succeed('Project created!');
    Formatter.success(`cd ${name} && npm install`);
  }
});
```

### 2. Database Migration CLI

```javascript
cli.command('migrate', {
  description: 'Database migrations',
  action: async (args) => {
    const action = args.positional[0];
    
    if (action === 'up') {
      const spinner = new Spinner('Running migrations...');
      spinner.start();
      await runMigrations();
      spinner.succeed('Migrations completed');
    } else if (action === 'down') {
      const confirm = await Prompt.confirm('Rollback last migration?');
      if (confirm) {
        await rollback();
        Formatter.success('Rolled back');
      }
    }
  }
});
```

### 3. Deployment CLI

```javascript
cli.command('deploy', {
  description: 'Deploy application',
  options: [
    { name: 'env', short: 'e', type: 'string', default: 'production' },
    { name: 'dry-run', type: 'boolean', description: 'Simulate' }
  ],
  action: async (args) => {
    const { env, dryRun } = args.options;
    
    Formatter.info(`Deploying to ${Formatter.bold(env)}`);
    
    if (dryRun) {
      Formatter.warn('Dry run mode - no actual deployment');
      return;
    }
    
    const spinner = new Spinner('Building...');
    spinner.start();
    await build();
    spinner.succeed('Build complete');
    
    spinner.message = 'Deploying...';
    spinner.start();
    await deploy(env);
    spinner.succeed(`Deployed to ${env}`);
  }
});
```

## 🎓 Comparaison avec Solutions Existantes

| Feature | Our CLI | Commander | Yargs | Oclif |
|---------|---------|-----------|-------|-------|
| Zero deps | ✅ | ✅ | ❌ | ❌ |
| Commands | ✅ | ✅ | ✅ | ✅ |
| Subcommands | ✅ | ✅ | ✅ | ✅ |
| Options parsing | ✅ | ✅ | ✅ | ✅ |
| Help generation | ✅ | ✅ | ✅ | ✅ |
| Prompts | ✅ | ❌ | ❌ | Via plugin |
| Spinner | ✅ | ❌ | ❌ | Via plugin |
| Table | ✅ | ❌ | ❌ | Via plugin |
| TypeScript | ❌ | ✅ | ✅ | ✅ |
| Plugins | ❌ | ❌ | ✅ | ✅ |

**Avantages** :
- Zero dependencies
- Batteries included (prompts, spinner, table)
- Simple et clair
- Minimal boilerplate

**Limitations** :
- Pas de TypeScript
- Pas de système de plugins
- Validation basique

## 📁 Structure

```
day-29-cli-framework/
├── index.js         ← Framework complet (650+ lignes)
├── index.test.js    ← 40+ tests
├── package.json
└── README.md
```

## 🎉 Semaine 5 : 9/10 jours

**29 jours · 1,160+ tests · 97% complet**

---

**Prochaine étape : Jour 30 - FINAL INTEGRATION PROJECT** 🎯

*"A good CLI is invisible. A great CLI is delightful."* — Developer UX Principle
