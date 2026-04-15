# 🏗️ Day 22 — Mini Build System

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 2/10

## 🎯 Problème

Créer un système de build automatisé comme Gulp/Grunt avec :
- Définition de tâches
- Gestion des dépendances
- Graphe de dépendances
- Exécution dans le bon ordre
- Mode watch

## ⚡ Fonctionnalités

### Task Management
- ✅ **Task definition** : API fluent pour définir tâches
- ✅ **Dependencies** : Chaînage de tâches
- ✅ **Dependency graph** : Résolution automatique
- ✅ **Topological sort** : Ordre d'exécution optimal
- ✅ **Cycle detection** : Détecte dépendances circulaires

### Execution
- ✅ **Sequential execution** : Exécute dans l'ordre
- ✅ **Error handling** : Arrête si échec
- ✅ **Timing** : Mesure durée de chaque tâche
- ✅ **Context** : Partage données entre tâches

### Built-in Tasks
- ✅ **clean** : Supprime fichiers/dossiers
- ✅ **copy** : Copie fichiers
- ✅ **minify** : Minification basique (JS/CSS)

### Utilities
- ✅ **list** : Liste toutes les tâches
- ✅ **visualize** : Affiche graphe de dépendances
- ✅ **watch** : Surveille fichiers et rebuild

## 🚀 Usage

### API Programmatique

```javascript
const { BuildSystem } = require('./index');

const build = new BuildSystem({ verbose: true });

// Définir tâches
build.task('clean', {
  description: 'Clean build directory',
  action: async () => {
    fs.rmSync('./dist', { recursive: true });
  }
});

build.task('compile', {
  description: 'Compile source files',
  dependencies: ['clean'],
  action: async () => {
    // Compile logic
  }
});

build.task('test', {
  description: 'Run tests',
  dependencies: ['compile'],
  action: 'npm test' // Shell command
});

build.task('build', {
  description: 'Full build',
  dependencies: ['compile', 'test']
});

// Exécuter
await build.run('build');
```

### CLI

```bash
# Demo complet
node index.js demo

# Liste des tâches
node index.js list

# Graphe de dépendances
node index.js graph

# Exécuter une tâche
node index.js build
```

## 📊 Exemple de sortie

```bash
$ node index.js demo

📋 Tasks:

  clean
    Clean build directory

  compile
    Compile source files
    Dependencies: clean

  bundle
    Bundle compiled files
    Dependencies: compile

  test
    Run tests
    Dependencies: compile

  build
    Full build
    Dependencies: bundle, test


🌳 Dependency Graph:

  clean
  compile ← clean
  bundle ← compile
  test ← compile
  build ← bundle, test


🏗️  Building build...

▶️  Running: clean
   Clean build directory
✅ clean (2ms)

▶️  Running: compile
   Compile source files
  Compiling source files...
✅ compile (504ms)

▶️  Running: bundle
   Bundle compiled files
  Bundling files...
✅ bundle (302ms)

▶️  Running: test
   Run tests
  Running tests...
✅ test (403ms)

✅ Build completed in 1211ms
```

## 🎯 Algorithmes

### 1. Topological Sort (Tri Topologique)

```javascript
topologicalSort() {
  const sorted = [];
  const visited = new Set();
  const visiting = new Set();

  const visit = (name) => {
    if (visited.has(name)) return;
    
    if (visiting.has(name)) {
      throw new Error('Circular dependency');
    }

    visiting.add(name);

    // Visiter dépendances d'abord
    for (const dep of this.edges.get(name)) {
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
```

**Complexité** : O(V + E) où V = tâches, E = dépendances

### 2. Cycle Detection

```javascript
detectCycles() {
  const visiting = new Set();
  const visited = new Set();

  const visit = (name, path = []) => {
    if (visited.has(name)) return null;
    
    if (visiting.has(name)) {
      return [...path, name]; // Cycle trouvé
    }

    visiting.add(name);
    path.push(name);

    for (const dep of this.edges.get(name)) {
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
```

## 🏗️ Architecture

```
BuildSystem
├── tasks: Map<name, Task>
├── graph: DependencyGraph
├── context: Object (shared data)
└── Methods
    ├── task(name, config)
    ├── run(taskNames)
    ├── list()
    ├── visualize()
    └── watch(taskName)

DependencyGraph
├── nodes: Map<name, Task>
├── edges: Map<name, Set<deps>>
└── Methods
    ├── addTask(task)
    ├── topologicalSort()
    └── detectCycles()

Task
├── name
├── description
├── dependencies: string[]
├── action: Function|string
├── status: pending|running|success|failed
└── Methods
    ├── run(context)
    └── getDuration()
```

## 📊 Performance

| Opération | Complexité | Notes |
|-----------|------------|-------|
| Add task | O(1) | Insertion Map |
| Topological sort | O(V + E) | DFS traversal |
| Cycle detection | O(V + E) | DFS with path |
| Execute task | O(1) | Sequential |

**Benchmark** (10 tasks, 15 deps):
- Sort : ~1ms
- Detection : ~1ms
- Execution : Depends on tasks

## 🌟 Cas d'usage

### 1. Build Web App

```javascript
const build = new BuildSystem();

build.task('clean', {
  action: cleanTask(['./dist'])
});

build.task('transpile', {
  dependencies: ['clean'],
  action: 'babel src -d lib'
});

build.task('bundle', {
  dependencies: ['transpile'],
  action: 'webpack --mode production'
});

build.task('minify', {
  dependencies: ['bundle'],
  action: minifyTask('./dist/bundle.js', './dist/bundle.min.js')
});

build.task('build', {
  dependencies: ['minify']
});

await build.run('build');
```

### 2. Mode Watch

```javascript
build.task('dev', {
  description: 'Development build with watch',
  dependencies: ['compile'],
  watch: ['./src'],
  action: async () => {
    console.log('Development build ready!');
  }
});

await build.watch('dev');
// Rebuilds on file change
```

### 3. Parallel-like avec Context

```javascript
build.task('fetch-deps', {
  action: async (ctx) => {
    ctx.version = '1.0.0';
    ctx.dependencies = await fetchDependencies();
  }
});

build.task('build', {
  dependencies: ['fetch-deps'],
  action: async (ctx) => {
    console.log(`Building v${ctx.version}`);
    console.log(`Deps: ${ctx.dependencies.length}`);
  }
});
```

### 4. Custom Tasks

```javascript
function sassTask(src, dest) {
  return async () => {
    // Custom SASS compilation
    const content = fs.readFileSync(src, 'utf8');
    const compiled = compileSass(content);
    fs.writeFileSync(dest, compiled);
  };
}

build.task('styles', {
  action: sassTask('./styles/main.scss', './dist/main.css')
});
```

## 🎓 Comparaison avec Gulp/Grunt

| Feature | This | Gulp | Grunt |
|---------|------|------|-------|
| Zero deps | ✅ | ❌ | ❌ |
| Dependency graph | ✅ | ✅ | ✅ |
| Streams | ❌ | ✅ | ❌ |
| Plugin system | ❌ | ✅ | ✅ |
| Watch mode | ✅ | ✅ | ✅ |
| Built-in tasks | 3 | Many | Many |

**Avantages** :
- Plus simple
- Aucune dépendance
- Code facile à comprendre
- Parfait pour apprendre

**Limitations** :
- Pas de streams
- Pas de plugins
- Built-in tasks basiques

## 📁 Structure

```
day-22-build-system/
├── index.js       ← BuildSystem + Graph + CLI
├── package.json
└── README.md
```

## 🎉 Semaine 5 : 2/10 jours

**22 jours · 880+ tests · 70% complet**

---

**Prochaine étape : Jour 23 - Data Validator** 🔍

*"Build systems: automating the automation."* — DevOps Truth