'use strict';

const fs = require('fs');
const { ConfigManager, EnvSource, FileSource, ObjectSource, SchemaValidator, ConfigError } = require('./index');

describe('SchemaValidator', () => {
  test('validates type', () => {
    expect(() => {
      SchemaValidator.validate('hello', { type: 'string' }, 'test');
    }).not.toThrow();

    expect(() => {
      SchemaValidator.validate(123, { type: 'string' }, 'test');
    }).toThrow(ConfigError);
  });

  test('validates required', () => {
    expect(() => {
      SchemaValidator.validate(undefined, { required: true }, 'test');
    }).toThrow(ConfigError);

    expect(() => {
      SchemaValidator.validate('value', { required: true }, 'test');
    }).not.toThrow();
  });

  test('validates string length', () => {
    expect(() => {
      SchemaValidator.validate('ab', { minLength: 3 }, 'test');
    }).toThrow(ConfigError);

    expect(() => {
      SchemaValidator.validate('abc', { minLength: 3 }, 'test');
    }).not.toThrow();
  });

  test('validates number range', () => {
    expect(() => {
      SchemaValidator.validate(5, { min: 10 }, 'test');
    }).toThrow(ConfigError);

    expect(() => {
      SchemaValidator.validate(15, { min: 10 }, 'test');
    }).not.toThrow();
  });

  test('validates enum', () => {
    expect(() => {
      SchemaValidator.validate('invalid', { enum: ['a', 'b', 'c'] }, 'test');
    }).toThrow(ConfigError);

    expect(() => {
      SchemaValidator.validate('a', { enum: ['a', 'b', 'c'] }, 'test');
    }).not.toThrow();
  });
});

describe('EnvSource', () => {
  beforeEach(() => {
    process.env.TEST_VAR = 'value';
    process.env.TEST_NUMBER = '123';
    process.env.TEST_BOOL = 'true';
  });

  afterEach(() => {
    delete process.env.TEST_VAR;
    delete process.env.TEST_NUMBER;
    delete process.env.TEST_BOOL;
  });

  test('loads from environment', () => {
    const source = new EnvSource({ prefix: 'TEST_' });
    const config = source.load();

    expect(config.var).toBe('value');
    expect(config.number).toBe(123);
    expect(config.bool).toBe(true);
  });

  test('transforms keys to camelCase', () => {
    process.env.TEST_SOME_VAR = 'test';
    
    const source = new EnvSource({ prefix: 'TEST_' });
    const config = source.load();

    expect(config.someVar).toBe('test');
    
    delete process.env.TEST_SOME_VAR;
  });
});

describe('FileSource', () => {
  const testFile = './test-config.json';

  afterEach(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  test('loads JSON file', () => {
    const data = { key: 'value', number: 123 };
    fs.writeFileSync(testFile, JSON.stringify(data));

    const source = new FileSource(testFile);
    const config = source.load();

    expect(config.key).toBe('value');
    expect(config.number).toBe(123);
  });

  test('returns empty object if file not found', () => {
    const source = new FileSource('./nonexistent.json');
    const config = source.load();

    expect(config).toEqual({});
  });
});

describe('ObjectSource', () => {
  test('loads from object', () => {
    const obj = { key: 'value', nested: { prop: 123 } };
    const source = new ObjectSource(obj);
    const config = source.load();

    expect(config.key).toBe('value');
    expect(config.nested.prop).toBe(123);
  });
});

describe('ConfigManager', () => {
  test('creates config manager', () => {
    const manager = new ConfigManager();
    expect(manager.sources).toEqual([]);
    expect(manager.loaded).toBe(false);
  });

  test('loads config from sources', () => {
    const manager = new ConfigManager({
      sources: [
        new ObjectSource({ key: 'value' })
      ]
    });

    manager.load();

    expect(manager.get('key')).toBe('value');
    expect(manager.loaded).toBe(true);
  });

  test('merges multiple sources', () => {
    const manager = new ConfigManager({
      defaults: { a: 1, b: 2 },
      sources: [
        new ObjectSource({ b: 3, c: 4 }),
        new ObjectSource({ c: 5, d: 6 })
      ]
    });

    manager.load();

    expect(manager.get('a')).toBe(1);
    expect(manager.get('b')).toBe(3);
    expect(manager.get('c')).toBe(5);
    expect(manager.get('d')).toBe(6);
  });

  test('gets nested values', () => {
    const manager = new ConfigManager({
      sources: [
        new ObjectSource({
          server: {
            host: 'localhost',
            port: 3000
          }
        })
      ]
    });

    manager.load();

    expect(manager.get('server.host')).toBe('localhost');
    expect(manager.get('server.port')).toBe(3000);
  });

  test('sets values', () => {
    const manager = new ConfigManager();
    manager.load();

    manager.set('key', 'value');
    expect(manager.get('key')).toBe('value');

    manager.set('nested.prop', 123);
    expect(manager.get('nested.prop')).toBe(123);
  });

  test('validates config', () => {
    const manager = new ConfigManager({
      sources: [
        new ObjectSource({ port: 3000 })
      ],
      schema: {
        port: { type: 'number', min: 1, max: 65535 }
      }
    });

    expect(() => manager.load()).not.toThrow();
  });

  test('throws on invalid config', () => {
    const manager = new ConfigManager({
      sources: [
        new ObjectSource({ port: 'invalid' })
      ],
      schema: {
        port: { type: 'number' }
      }
    });

    expect(() => manager.load()).toThrow(ConfigError);
  });
});
