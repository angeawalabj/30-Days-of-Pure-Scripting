'use strict';

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

/**
 * ============================================================
 * DAY 22 — Mini Build System (Task Runner)
 * ============================================================
 * Algorithme  : Dependency Graph + Topological Sort
 * Complexité  : O(V + E) où V = tasks, E = dependencies
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Task Definition ─────────────────────────────────────────

class Task {
  constructor(name, config) {
    this.name = name;
    this.description = config.description || '';
    this.dependencies = config.dependencies || [];
    this.action = config.action || null;
    this.watch = config.watch || [];
    this.output = config.output || null;
    
    this.status = 'pending'; // pending, running, success, failed
    this.startTime = null;
    this.endTime = null;
    this.error = null;
  }

  async run(context) {
    this.status = 'running';
    this.startTime = Date.now();

    try {
      if (typeof this.action === 'function') {
        await this.action(context);
      } else if (typeof this.action === 'string') {
        // Shell command
        const { stdout, stderr } = await execAsync(this.action);
        if (stderr) console.error(stderr);
      }

      this.status = 'success';
      this.endTime = Date.now();
      
      return { success: true };
      
    } catch (err) {
      this.status = 'failed';
      this.endTime = Date.now();
      this.error = err.message;
      
      return { success: false, error: err.message };
    }
  }

  getDuration() {
    if (!this.startTime || !this.endTime) return 0;
    return this.endTime - this.startTime;
  }
}

// ─── Dependency Graph ────────────────────────────────────────

class DependencyGraph {
  constructor() {
    this.nodes = new Map(); // task name → Task
    this.edges = new Map(); // task name → Set(dependencies)
  }

  addTask(task) {
    this.nodes.set(task.name, task);
    this.edges.set(task.name, new Set(task.dependencies));
  }

  /**
   * Tri topologique pour ordre d'exécution
   */
  topologicalSort() {
    const sorted = [];
    const visited = new Set();
    const visiting = new Set();

    const visit = (name) => {
      if (visited.has(name)) return;
      
      if (visiting.has(name)) {
        throw new Error(`Circular dependency detected: ${name}`);
      }

      visiting.add(name);

      const deps = this.edges.get(name) || new Set();
      for (const dep of deps) {
        if (!this.nodes.has(dep)) {
          throw new Error(`Dependency not found: ${dep} (required by ${name})`);
        }
        visit(dep);
      }

      visiting.delete(name);
      visited.add(name);
      sorted.push(name);
    };

    for (const name of this.nodes.keys()) {
      visit(name);
    }

    return sorted;
  }

  /**
   * Détecte les cycles dans le graphe
   */
  detectCycles() {
    const visiting = new Set();
    const visited = new Set();

    const visit = (name, path = []) => {
      if (visited.has(name)) return null;
      
      if (visiting.has(name)) {
        return [...path, name];
      }

      visiting.add(name);
      path.push(name);

      const deps = this.edges.get(name) || new Set();
      for (const dep of deps) {
        const cycle = visit(dep, [...path]);
        if (cycle) return cycle;
      }

      visiting.delete(name);
      visited.add(name);
      
      return null;
    };

    for (const name of this.nodes.keys()) {
      const cycle = visit(name);
      if (cycle) return cycle;
    }

    return null;
  }
}

// ─── Build System ────────────────────────────────────────────

class BuildSystem {
  constructor(config = {}) {
    this.tasks = new Map();
    this.graph = new DependencyGraph();
    this.context = config.context || {};
    this.verbose = config.verbose || false;
  }

  /**
   * Définit une tâche
   */
  task(name, config) {
    if (typeof config === 'function') {
      config = { action: config };
    }

    const task = new Task(name, config);
    this.tasks.set(name, task);
    this.graph.addTask(task);

    return this;
  }

  /**
   * Exécute une ou plusieurs tâches
   */
  async run(taskNames) {
    if (typeof taskNames === 'string') {
      taskNames = [taskNames];
    }

    // Vérifier que toutes les tâches existent
    for (const name of taskNames) {
      if (!this.tasks.has(name)) {
        throw new Error(`Task not found: ${name}`);
      }
    }

    // Détecter cycles
    const cycle = this.graph.detectCycles();
    if (cycle) {
      throw new Error(`Circular dependency: ${cycle.join(' → ')}`);
    }

    // Obtenir ordre d'exécution
    const allTasks = this.graph.topologicalSort();
    
    // Filtrer pour inclure seulement les tâches demandées et leurs dépendances
    const requiredTasks = new Set();
    
    const addWithDeps = (name) => {
      requiredTasks.add(name);
      const task = this.tasks.get(name);
      for (const dep of task.dependencies) {
        addWithDeps(dep);
      }
    };

    for (const name of taskNames) {
      addWithDeps(name);
    }

    const orderedTasks = allTasks.filter(name => requiredTasks.has(name));

    console.log(`\n🏗️  Building ${taskNames.join(', ')}...\n`);

    // Exécuter dans l'ordre
    const results = [];
    
    for (const name of orderedTasks) {
      const task = this.tasks.get(name);
      
      if (this.verbose) {
        console.log(`▶️  Running: ${task.name}`);
        if (task.description) {
          console.log(`   ${task.description}`);
        }
      }

      const result = await task.run(this.context);
      results.push({ task: name, ...result });

      if (result.success) {
        const duration = task.getDuration();
        console.log(`✅ ${task.name} (${duration}ms)`);
      } else {
        console.error(`❌ ${task.name} failed: ${result.error}`);
        throw new Error(`Build failed at task: ${task.name}`);
      }
    }

    const totalTime = results.reduce((sum, r) => {
      const task = this.tasks.get(r.task);
      return sum + task.getDuration();
    }, 0);

    console.log(`\n✅ Build completed in ${totalTime}ms\n`);

    return results;
  }

  /**
   * Liste toutes les tâches
   */
  list() {
    console.log('\n📋 Available Tasks:\n');
    
    for (const [name, task] of this.tasks) {
      console.log(`  ${name}`);
      if (task.description) {
        console.log(`    ${task.description}`);
      }
      if (task.dependencies.length > 0) {
        console.log(`    Dependencies: ${task.dependencies.join(', ')}`);
      }
      console.log('');
    }
  }

  /**
   * Visualise le graphe de dépendances
   */
  visualize() {
    console.log('\n🌳 Dependency Graph:\n');
    
    const sorted = this.graph.topologicalSort();
    
    for (const name of sorted) {
      const task = this.tasks.get(name);
      const deps = task.dependencies;
      
      if (deps.length === 0) {
        console.log(`  ${name}`);
      } else {
        console.log(`  ${name} ← ${deps.join(', ')}`);
      }
    }
    
    console.log('');
  }

  /**
   * Mode watch (surveillance de fichiers)
   */
  async watch(taskName) {
    const task = this.tasks.get(taskName);
    
    if (!task) {
      throw new Error(`Task not found: ${taskName}`);
    }

    if (task.watch.length === 0) {
      throw new Error(`Task ${taskName} has no watch patterns`);
    }

    console.log(`\n👀 Watching for changes...\n`);
    console.log(`Task: ${taskName}`);
    console.log(`Patterns: ${task.watch.join(', ')}\n`);

    // Surveiller fichiers
    const watchers = [];
    
    for (const pattern of task.watch) {
      const watcher = fs.watch(pattern, { recursive: true }, async (event, filename) => {
        console.log(`\n📝 File changed: ${filename}`);
        console.log(`⚡ Rebuilding...\n`);
        
        try {
          await this.run(taskName);
        } catch (err) {
          console.error(`Build failed: ${err.message}`);
        }
      });
      
      watchers.push(watcher);
    }

    // Initial build
    await this.run(taskName);

    // Keep process alive
    process.on('SIGINT', () => {
      console.log('\n\n👋 Stopping watch mode...\n');
      watchers.forEach(w => w.close());
      process.exit(0);
    });
  }
}

// ─── Built-in Tasks ──────────────────────────────────────────

/**
 * Tâche de nettoyage
 */
function cleanTask(dirs) {
  return async () => {
    for (const dir of dirs) {
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
        console.log(`  Cleaned: ${dir}`);
      }
    }
  };
}

/**
 * Tâche de copie
 */
function copyTask(src, dest) {
  return async () => {
    if (!fs.existsSync(path.dirname(dest))) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
    }
    fs.copyFileSync(src, dest);
    console.log(`  Copied: ${src} → ${dest}`);
  };
}

/**
 * Tâche de minification (simple)
 */
function minifyTask(src, dest) {
  return async () => {
    const content = fs.readFileSync(src, 'utf8');
    
    // Simple minification (remove comments, whitespace)
    const minified = content
      .replace(/\/\*[\s\S]*?\*\//g, '') // Block comments
      .replace(/\/\/.*/g, '')            // Line comments
      .replace(/\s+/g, ' ')              // Multiple spaces
      .trim();

    fs.writeFileSync(dest, minified);
    
    const originalSize = Buffer.from(content).length;
    const minifiedSize = Buffer.from(minified).length;
    const savings = ((1 - minifiedSize / originalSize) * 100).toFixed(1);
    
    console.log(`  Minified: ${src} (saved ${savings}%)`);
  };
}

// ─── Example Build File ──────────────────────────────────────

function exampleBuild() {
  const build = new BuildSystem({ verbose: true });

  // Clean task
  build.task('clean', {
    description: 'Clean build directory',
    action: cleanTask(['./dist'])
  });

  // Compile task
  build.task('compile', {
    description: 'Compile source files',
    dependencies: ['clean'],
    action: async () => {
      console.log('  Compiling source files...');
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  });

  // Bundle task
  build.task('bundle', {
    description: 'Bundle compiled files',
    dependencies: ['compile'],
    action: async () => {
      console.log('  Bundling files...');
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  });

  // Test task
  build.task('test', {
    description: 'Run tests',
    dependencies: ['compile'],
    action: async () => {
      console.log('  Running tests...');
      await new Promise(resolve => setTimeout(resolve, 400));
    }
  });

  // Build task
  build.task('build', {
    description: 'Full build',
    dependencies: ['bundle', 'test']
  });

  return build;
}

// ─── CLI ─────────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js <task> [options]
  node index.js list
  node index.js graph
  node index.js demo

Commands:
  <task>    Run a specific task
  list      List all tasks
  graph     Show dependency graph
  demo      Run example build

Examples:
  node index.js demo
  node index.js build
    `);
    process.exit(0);
  }

  try {
    if (command === 'demo') {
      const build = exampleBuild();
      
      console.log('📋 Tasks:');
      build.list();
      
      console.log('🌳 Graph:');
      build.visualize();
      
      await build.run('build');
      
    } else if (command === 'list') {
      const build = exampleBuild();
      build.list();
      
    } else if (command === 'graph') {
      const build = exampleBuild();
      build.visualize();
      
    } else {
      const build = exampleBuild();
      await build.run(command);
    }

  } catch (err) {
    console.error(`\n❌ Error: ${err.message}\n`);
    process.exit(1);
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  BuildSystem,
  Task,
  DependencyGraph,
  cleanTask,
  copyTask,
  minifyTask,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}