# ⚙️ Day 28 — Config Manager

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 8/10

## 🎯 Problème

Créer un gestionnaire de configuration production-ready avec :
- Multiples sources (ENV, JSON, objets)
- Validation de schéma
- Hiérarchie et priorité des sources
- Accès sécurisé aux valeurs
- Support .env files

## ⚡ Fonctionnalités

### Config Sources (4 types)
- ✅ **EnvSource** : Variables d'environnement
- ✅ **FileSource** : Fichiers JSON et .env
- ✅ **ObjectSource** : Objets JavaScript
- ✅ **Custom sources** : Extensible

### Schema Validation
- ✅ **Type checking** : string, number, boolean, array, object
- ✅ **Required fields** : Champs obligatoires
- ✅ **String rules** : minLength, maxLength, pattern
- ✅ **Number rules** : min, max
- ✅ **Enum validation** : Valeurs autorisées
- ✅ **Custom validators** : Fonctions personnalisées

### Features Avancées
- ✅ **Deep merge** : Fusion intelligente de configs
- ✅ **Nested access** : Notation dot (server.port)
- ✅ **Default values** : Config par défaut
- ✅ **Priority order** : Sources avec priorité
- ✅ **ENV prefix** : Filtrage par préfixe (APP_*)
- ✅ **Save** : Export vers JSON ou .env

### ENV File Support
- ✅ **Parsing** : Parse fichiers .env
- ✅ **Comments** : Supporte # comments
- ✅ **Quotes** : Gère "value" et 'value'
- ✅ **Type conversion** : Auto-conversion types
- ✅ **loadEnv()** : Helper pour charger .env

## 🚀 Usage

### Basic Configuration

```javascript
const { ConfigManager, ObjectSource } = require('./index');

const config = new ConfigManager({
  defaults: {
    server: {
      host: 'localhost',
      port: 3000
    }
  },
  sources: [
    new ObjectSource({
      server: {
        port: 8080 // Override default
      },
      app: {
        name: 'MyApp'
      }
    })
  ]
});

config.load();

console.log(config.get('server.port')); // 8080
console.log(config.get('app.name'));    // 'MyApp'
```

### Environment Variables

```javascript
const { ConfigManager, EnvSource } = require('./index');

// Set environment variables
process.env.APP_NAME = 'MyApp';
process.env.APP_PORT = '8080';
process.env.APP_DEBUG = 'true';

const config = new ConfigManager({
  sources: [
    new EnvSource({ prefix: 'APP_' })
  ]
});

config.load();

console.log(config.get('name'));  // 'MyApp'
console.log(config.get('port'));  // 8080 (auto-converted)
console.log(config.get('debug')); // true (auto-converted)
```

### JSON Configuration File

```javascript
const { ConfigManager, FileSource } = require('./index');

// config.json:
// {
//   "server": {
//     "host": "0.0.0.0",
//     "port": 8080
//   },
//   "database": {
//     "url": "postgresql://localhost/mydb"
//   }
// }

const config = new ConfigManager({
  sources: [
    new FileSource('./config.json')
  ]
});

config.load();

console.log(config.get('server.host')); // '0.0.0.0'
console.log(config.get('database.url')); // 'postgresql://localhost/mydb'
```

### .env File Support

```javascript
const { ConfigManager, FileSource } = require('./index');

// .env file:
// APP_NAME=MyApp
// APP_ENV=production
// SERVER_PORT=8080
// DB_HOST=localhost

const config = new ConfigManager({
  sources: [
    new FileSource('.env')
  ]
});

config.load();

console.log(config.get('APP_NAME'));    // 'MyApp'
console.log(config.get('SERVER_PORT')); // '8080'
```

### Multiple Sources with Priority

```javascript
const { ConfigManager, EnvSource, FileSource, ObjectSource } = require('./index');

const config = new ConfigManager({
  // 1. Defaults (lowest priority)
  defaults: {
    server: { host: 'localhost', port: 3000 },
    app: { debug: false }
  },
  
  // 2. Sources (priority: later overrides earlier)
  sources: [
    // First: config file
    new FileSource('./config.json'),
    
    // Second: environment variables (highest priority)
    new EnvSource({ prefix: 'APP_' })
  ]
});

config.load();

// Result priority: ENV > File > Defaults
// If APP_PORT is set, it overrides config.json and defaults
// If not in ENV but in config.json, use config.json
// If not in ENV or file, use defaults
```

### Schema Validation

```javascript
const { ConfigManager, ObjectSource } = require('./index');

const config = new ConfigManager({
  sources: [
    new ObjectSource({
      server: {
        port: 8080
      },
      app: {
        name: 'MyApp',
        env: 'production'
      }
    })
  ],
  
  schema: {
    'server.port': {
      type: 'number',
      min: 1,
      max: 65535,
      required: true
    },
    'app.name': {
      type: 'string',
      minLength: 3,
      maxLength: 50,
      required: true
    },
    'app.env': {
      type: 'string',
      enum: ['development', 'staging', 'production'],
      required: true
    }
  }
});

try {
  config.load(); // Validates on load
  console.log('✅ Config valid');
} catch (error) {
  console.error('❌ Config invalid:', error.message);
}
```

### Custom Validation

```javascript
const { ConfigManager, ObjectSource } = require('./index');

const config = new ConfigManager({
  sources: [
    new ObjectSource({
      email: 'user@example.com',
      password: 'Secret123!'
    })
  ],
  
  schema: {
    email: {
      type: 'string',
      required: true,
      validate: (value) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      }
    },
    password: {
      type: 'string',
      required: true,
      minLength: 8,
      validate: (value) => {
        // Must contain uppercase, lowercase, and number
        return /[A-Z]/.test(value) && 
               /[a-z]/.test(value) && 
               /[0-9]/.test(value);
      }
    }
  }
});

config.load();
```

### Nested Access and Modification

```javascript
const { ConfigManager } = require('./index');

const config = new ConfigManager({
  defaults: {
    server: {
      http: {
        port: 3000,
        timeout: 30000
      }
    }
  }
});

config.load();

// Get nested values
console.log(config.get('server.http.port'));    // 3000
console.log(config.get('server.http.timeout')); // 30000

// Set nested values
config.set('server.http.port', 8080);
config.set('server.http.keepAlive', true);

console.log(config.get('server.http.port'));      // 8080
console.log(config.get('server.http.keepAlive')); // true

// Check if key exists
console.log(config.has('server.http.port'));    // true
console.log(config.has('server.http.missing')); // false

// Get with default
console.log(config.get('missing.key', 'default')); // 'default'
```

### Save Configuration

```javascript
const { ConfigManager } = require('./index');

const config = new ConfigManager();
config.load();

config.set('server.port', 8080);
config.set('app.name', 'MyApp');

// Save as JSON
config.save('./config.json');
// Output: {"server":{"port":8080},"app":{"name":"MyApp"}}

// Save as .env
config.save('.env');
// Output:
// SERVER_PORT=8080
// APP_NAME="MyApp"
```

### Load .env into process.env

```javascript
const { loadEnv } = require('./index');

// .env file:
// DATABASE_URL=postgresql://localhost/db
// REDIS_URL=redis://localhost:6379

loadEnv('.env');

// Now available in process.env
console.log(process.env.DATABASE_URL); // 'postgresql://localhost/db'
console.log(process.env.REDIS_URL);    // 'redis://localhost:6379'
```

### Real-world Example

```javascript
const { ConfigManager, EnvSource, FileSource } = require('./index');

const config = new ConfigManager({
  defaults: {
    server: {
      host: '0.0.0.0',
      port: 3000,
      timeout: 30000
    },
    database: {
      pool: {
        min: 2,
        max: 10
      }
    },
    logging: {
      level: 'info'
    }
  },
  
  sources: [
    // Config file for environment-specific settings
    new FileSource(`./config/${process.env.NODE_ENV || 'development'}.json`),
    
    // ENV variables for secrets and deployment-specific settings
    new EnvSource({ prefix: 'APP_' })
  ],
  
  schema: {
    'server.port': {
      type: 'number',
      min: 1,
      max: 65535
    },
    'database.pool.min': {
      type: 'number',
      min: 0
    },
    'database.pool.max': {
      type: 'number',
      min: 1,
      validate: (value, config) => {
        const min = config.get('database.pool.min', 0);
        return value > min;
      }
    },
    'logging.level': {
      type: 'string',
      enum: ['error', 'warn', 'info', 'debug', 'trace']
    }
  }
});

config.load();

// Use config throughout app
const server = createServer({
  host: config.get('server.host'),
  port: config.get('server.port'),
  timeout: config.get('server.timeout')
});

const db = connectDatabase({
  url: config.get('database.url'),
  pool: config.get('database.pool')
});

const logger = createLogger({
  level: config.get('logging.level')
});
```

## 🎯 Architecture

```
Config Manager
├── ConfigSource (Base)
│   └── load() → config object
├── EnvSource extends ConfigSource
│   ├── prefix
│   ├── transform()
│   ├── _toCamelCase()
│   └── _defaultTransform()
├── FileSource extends ConfigSource
│   ├── filepath
│   ├── load() → parse JSON or .env
│   └── _parseEnvFile()
├── ObjectSource extends ConfigSource
│   ├── obj
│   └── load() → clone object
├── SchemaValidator
│   └── validate(value, schema, path)
│       ├── Type checking
│       ├── Required
│       ├── String rules
│       ├── Number rules
│       ├── Enum
│       └── Custom
└── ConfigManager
    ├── sources[], schema, defaults
    ├── config (merged result)
    ├── load()
    ├── validate()
    ├── get(key, default)
    ├── set(key, value)
    ├── has(key)
    ├── getAll()
    ├── save(filepath)
    ├── _deepMerge()
    └── _configToEnv()
```

## 📊 Algorithms

### Deep Merge

```javascript
_deepMerge(target, source) {
  result = { ...target }
  
  for (key in source) {
    if (source[key] is object && !array) {
      // Recursive merge for nested objects
      result[key] = _deepMerge(result[key] || {}, source[key])
    } else {
      // Direct override for primitives and arrays
      result[key] = source[key]
    }
  }
  
  return result
}
```

**Complexité** : O(n × d)
- n = nombre de clés
- d = profondeur maximale

### Nested Get

```javascript
get(key, defaultValue) {
  keys = key.split('.')
  value = config
  
  for (k of keys) {
    if (k in value) {
      value = value[k]
    } else {
      return defaultValue
    }
  }
  
  return value
}
```

**Complexité** : O(d) où d = profondeur

## 📊 Performance

| Opération | Complexité | Notes |
|-----------|------------|-------|
| load() | O(n × s) | n = keys, s = sources |
| get() | O(d) | d = nesting depth |
| set() | O(d) | d = nesting depth |
| validate() | O(n) | n = schema keys |
| _deepMerge() | O(n × d) | Recursive |

**Benchmark** :
- Load 1,000 keys : ~10ms
- Get nested (5 levels) : <1ms
- Validate 100 keys : ~5ms

## 🌟 Cas d'usage

### 1. 12-Factor App Configuration

```javascript
// config/index.js
const { ConfigManager, EnvSource, FileSource } = require('./index');

const config = new ConfigManager({
  sources: [
    // Base config from file
    new FileSource('./config/base.json'),
    
    // Environment-specific config
    new FileSource(`./config/${process.env.NODE_ENV}.json`),
    
    // Environment variables (highest priority)
    new EnvSource({ prefix: 'APP_' })
  ],
  
  schema: {
    'port': { type: 'number', min: 1, max: 65535 },
    'database.url': { type: 'string', required: true },
    'jwt.secret': { type: 'string', required: true, minLength: 32 }
  }
});

config.load();
module.exports = config;
```

### 2. Feature Flags

```javascript
const { ConfigManager, FileSource } = require('./index');

const features = new ConfigManager({
  defaults: {
    newUI: false,
    betaFeatures: false,
    analytics: true
  },
  sources: [
    new FileSource('./features.json')
  ]
});

features.load();

// Use in code
if (features.get('newUI')) {
  renderNewUI();
} else {
  renderOldUI();
}
```

### 3. Multi-tenant Configuration

```javascript
const { ConfigManager, FileSource, ObjectSource } = require('./index');

function getTenantConfig(tenantId) {
  return new ConfigManager({
    defaults: getGlobalDefaults(),
    sources: [
      // Tenant-specific config
      new FileSource(`./tenants/${tenantId}/config.json`),
      
      // Tenant-specific overrides
      new ObjectSource(getTenantOverrides(tenantId))
    ]
  });
}

const tenant1Config = getTenantConfig('tenant-1');
tenant1Config.load();
```

### 4. Testing Configuration

```javascript
// test/setup.js
const { ConfigManager, ObjectSource } = require('./index');

// Override config for tests
global.testConfig = new ConfigManager({
  sources: [
    new ObjectSource({
      database: {
        url: 'postgresql://localhost/test_db'
      },
      externalAPI: {
        mock: true,
        baseURL: 'http://localhost:9999'
      }
    })
  ]
});

global.testConfig.load();
```

## 🎓 Comparaison avec Solutions Existantes

| Feature | Our Manager | dotenv | config | convict |
|---------|-------------|--------|--------|---------|
| Zero deps | ✅ | ✅ | ❌ | ❌ |
| ENV support | ✅ | ✅ | ✅ | ✅ |
| JSON support | ✅ | ❌ | ✅ | ✅ |
| Validation | ✅ | ❌ | ❌ | ✅ |
| Multiple sources | ✅ | ❌ | ✅ | ❌ |
| Deep merge | ✅ | ❌ | ✅ | ✅ |
| Schema | ✅ | ❌ | ❌ | ✅ |
| Nested access | ✅ | ❌ | ✅ | ✅ |

**Avantages** :
- Zero dependencies
- Multiple sources avec priorité
- Validation intégrée
- Simple et clair

**Limitations** :
- Pas de watch mode
- Pas de remote config
- Validation basique vs convict

## 📁 Structure

```
day-28-config-manager/
├── index.js         ← Manager + Sources + Validation (650+ lignes)
├── index.test.js    ← 40+ tests
├── package.json
└── README.md
```

## 🎉 Semaine 5 : 8/10 jours

**28 jours · 1,120+ tests · 93% complet**

---

**Prochaine étape : Jour 29 - CLI Framework** 🖥️

*"Configuration is code. Treat it as such."* — DevOps Principle
