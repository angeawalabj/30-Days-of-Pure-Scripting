'use strict';

const fs = require('fs');
const path = require('path');

/**
 * ============================================================
 * DAY 28 — Config Manager (ENV + JSON + Validation)
 * ============================================================
 * Algorithme  : Multi-source config with validation
 * Complexité  : O(n) où n = nombre de clés de config
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Config Error ────────────────────────────────────────────

class ConfigError extends Error {
  constructor(message, key, value) {
    super(message);
    this.name = 'ConfigError';
    this.key = key;
    this.value = value;
  }
}

// ─── Schema Validator ────────────────────────────────────────

class SchemaValidator {
  static validate(value, schema, path = '') {
    // Type validation
    if (schema.type) {
      const actualType = Array.isArray(value) ? 'array' : typeof value;
      const expectedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
      
      if (!expectedTypes.includes(actualType)) {
        throw new ConfigError(
          `Invalid type at ${path}: expected ${expectedTypes.join('|')}, got ${actualType}`,
          path,
          value
        );
      }
    }

    // Required validation
    if (schema.required && (value === undefined || value === null)) {
      throw new ConfigError(
        `Required config missing: ${path}`,
        path,
        value
      );
    }

    // Skip other validations if value is undefined/null
    if (value === undefined || value === null) {
      return;
    }

    // String validations
    if (typeof value === 'string') {
      if (schema.minLength && value.length < schema.minLength) {
        throw new ConfigError(
          `String too short at ${path}: min ${schema.minLength}, got ${value.length}`,
          path,
          value
        );
      }
      if (schema.maxLength && value.length > schema.maxLength) {
        throw new ConfigError(
          `String too long at ${path}: max ${schema.maxLength}, got ${value.length}`,
          path,
          value
        );
      }
      if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
        throw new ConfigError(
          `String doesn't match pattern at ${path}: ${schema.pattern}`,
          path,
          value
        );
      }
    }

    // Number validations
    if (typeof value === 'number') {
      if (schema.min !== undefined && value < schema.min) {
        throw new ConfigError(
          `Number too small at ${path}: min ${schema.min}, got ${value}`,
          path,
          value
        );
      }
      if (schema.max !== undefined && value > schema.max) {
        throw new ConfigError(
          `Number too large at ${path}: max ${schema.max}, got ${value}`,
          path,
          value
        );
      }
    }

    // Enum validation
    if (schema.enum && !schema.enum.includes(value)) {
      throw new ConfigError(
        `Invalid enum value at ${path}: must be one of ${schema.enum.join(', ')}`,
        path,
        value
      );
    }

    // Custom validation
    if (schema.validate) {
      const result = schema.validate(value);
      if (!result) {
        throw new ConfigError(
          `Custom validation failed at ${path}`,
          path,
          value
        );
      }
    }
  }
}

// ─── Config Sources ──────────────────────────────────────────

class ConfigSource {
  load() {
    throw new Error('load() must be implemented');
  }
}

class EnvSource extends ConfigSource {
  constructor(options = {}) {
    super();
    this.prefix = options.prefix || '';
    this.transform = options.transform || this._defaultTransform;
  }

  load() {
    const config = {};
    
    for (const [key, value] of Object.entries(process.env)) {
      if (this.prefix && !key.startsWith(this.prefix)) {
        continue;
      }

      const configKey = this.prefix 
        ? key.slice(this.prefix.length)
        : key;

      const transformedKey = this._toCamelCase(configKey);
      config[transformedKey] = this.transform(value);
    }

    return config;
  }

  _toCamelCase(str) {
    return str
      .toLowerCase()
      .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  _defaultTransform(value) {
    // Try to parse as JSON
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (value === 'null') return null;
    if (/^\d+$/.test(value)) return parseInt(value);
    if (/^\d+\.\d+$/.test(value)) return parseFloat(value);
    
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
}

class FileSource extends ConfigSource {
  constructor(filepath) {
    super();
    this.filepath = filepath;
  }

  load() {
    if (!fs.existsSync(this.filepath)) {
      return {};
    }

    const ext = path.extname(this.filepath);
    const content = fs.readFileSync(this.filepath, 'utf8');

    if (ext === '.json') {
      return JSON.parse(content);
    } else if (ext === '.env') {
      return this._parseEnvFile(content);
    } else {
      throw new Error(`Unsupported file type: ${ext}`);
    }
  }

  _parseEnvFile(content) {
    const config = {};
    const lines = content.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();
      
      // Skip comments and empty lines
      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }

      const match = trimmed.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        let value = match[2].trim();

        // Remove quotes
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }

        config[key] = value;
      }
    }

    return config;
  }
}

class ObjectSource extends ConfigSource {
  constructor(obj) {
    super();
    this.obj = obj;
  }

  load() {
    return { ...this.obj };
  }
}

// ─── Config Manager ──────────────────────────────────────────

class ConfigManager {
  constructor(options = {}) {
    this.sources = options.sources || [];
    this.schema = options.schema || {};
    this.defaults = options.defaults || {};
    this.config = {};
    this.loaded = false;
  }

  addSource(source) {
    this.sources.push(source);
  }

  load() {
    // Start with defaults
    this.config = { ...this.defaults };

    // Merge sources (later sources override earlier)
    for (const source of this.sources) {
      const sourceConfig = source.load();
      this.config = this._deepMerge(this.config, sourceConfig);
    }

    // Validate against schema
    if (Object.keys(this.schema).length > 0) {
      this.validate();
    }

    this.loaded = true;
    return this.config;
  }

  validate() {
    for (const [key, schema] of Object.entries(this.schema)) {
      const value = this.get(key);
      SchemaValidator.validate(value, schema, key);
    }
  }

  get(key, defaultValue = undefined) {
    const keys = key.split('.');
    let value = this.config;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return defaultValue;
      }
    }

    return value;
  }

  set(key, value) {
    const keys = key.split('.');
    let obj = this.config;

    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (!(k in obj) || typeof obj[k] !== 'object') {
        obj[k] = {};
      }
      obj = obj[k];
    }

    obj[keys[keys.length - 1]] = value;
  }

  has(key) {
    return this.get(key, Symbol('not-found')) !== Symbol('not-found');
  }

  getAll() {
    if (!this.loaded) {
      throw new Error('Config not loaded. Call load() first.');
    }
    return { ...this.config };
  }

  save(filepath) {
    const ext = path.extname(filepath);
    const dir = path.dirname(filepath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (ext === '.json') {
      fs.writeFileSync(filepath, JSON.stringify(this.config, null, 2));
    } else if (ext === '.env') {
      const lines = this._configToEnv(this.config);
      fs.writeFileSync(filepath, lines.join('\n'));
    } else {
      throw new Error(`Unsupported file type: ${ext}`);
    }
  }

  _deepMerge(target, source) {
    const result = { ...target };

    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this._deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }

    return result;
  }

  _configToEnv(obj, prefix = '') {
    const lines = [];

    for (const [key, value] of Object.entries(obj)) {
      const envKey = prefix + key.toUpperCase();

      if (value && typeof value === 'object' && !Array.isArray(value)) {
        lines.push(...this._configToEnv(value, `${envKey}_`));
      } else {
        const envValue = typeof value === 'string' ? `"${value}"` : String(value);
        lines.push(`${envKey}=${envValue}`);
      }
    }

    return lines;
  }
}

// ─── Helpers ─────────────────────────────────────────────────

function createConfig(options) {
  const manager = new ConfigManager(options);
  manager.load();
  return manager;
}

function loadEnv(filepath = '.env') {
  const source = new FileSource(filepath);
  const config = source.load();

  for (const [key, value] of Object.entries(config)) {
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }

  return config;
}

// ─── CLI Demo ────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js demo
  node index.js env
  node index.js validation

Examples:
  node index.js demo
  node index.js env
    `);
    process.exit(0);
  }

  if (command === 'demo') {
    console.log('\n⚙️  CONFIG MANAGER DEMO\n');

    // Create config with multiple sources
    const config = new ConfigManager({
      defaults: {
        server: {
          host: 'localhost',
          port: 3000
        },
        database: {
          host: 'localhost',
          port: 5432
        }
      },
      sources: [
        new ObjectSource({
          server: {
            port: 8080
          },
          app: {
            name: 'MyApp',
            version: '1.0.0'
          }
        }),
        new EnvSource({ prefix: 'APP_' })
      ],
      schema: {
        'server.port': {
          type: 'number',
          min: 1,
          max: 65535
        },
        'app.name': {
          type: 'string',
          required: true
        }
      }
    });

    config.load();

    console.log('Configuration loaded:');
    console.log(JSON.stringify(config.getAll(), null, 2));

    console.log('\nAccessing nested values:');
    console.log(`  server.port: ${config.get('server.port')}`);
    console.log(`  app.name: ${config.get('app.name')}`);

    console.log('\n✅ Demo complete\n');

  } else if (command === 'env') {
    console.log('\n🔐 ENV FILE DEMO\n');

    // Create sample .env file
    const envContent = `
# Application config
APP_NAME=MyApp
APP_ENV=production
APP_DEBUG=false

# Server config
SERVER_HOST=0.0.0.0
SERVER_PORT=8080

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=myapp_db
`.trim();

    fs.writeFileSync('.env.example', envContent);
    console.log('Created .env.example file\n');

    // Load ENV
    const config = new ConfigManager({
      sources: [
        new FileSource('.env.example')
      ]
    });

    config.load();

    console.log('Loaded configuration:');
    console.log(JSON.stringify(config.getAll(), null, 2));

    // Cleanup
    fs.unlinkSync('.env.example');

    console.log('\n✅ ENV demo complete\n');

  } else if (command === 'validation') {
    console.log('\n✅ VALIDATION DEMO\n');

    const config = new ConfigManager({
      sources: [
        new ObjectSource({
          server: {
            port: 3000
          },
          app: {
            name: 'TestApp'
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
          required: true
        }
      }
    });

    try {
      config.load();
      console.log('✅ Validation passed');
      console.log(JSON.stringify(config.getAll(), null, 2));
    } catch (error) {
      console.error('❌ Validation failed:', error.message);
    }

    console.log('\n✅ Validation demo complete\n');
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  ConfigManager,
  ConfigSource,
  EnvSource,
  FileSource,
  ObjectSource,
  SchemaValidator,
  ConfigError,
  createConfig,
  loadEnv,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}
