# 🧪 Day 26 — Testing Framework

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 6/10

## 🎯 Problème

Créer un framework de testing complet comme Jest/Mocha avec :
- Assertions (matchers)
- Test suites et test runner
- Hooks (beforeEach, afterEach, etc.)
- Reporters (console, JSON)
- Support async/await

## ⚡ Fonctionnalités

### Assertions (12+ Matchers)
- ✅ **toBe()** : Égalité stricte (===)
- ✅ **toEqual()** : Égalité profonde (objets/arrays)
- ✅ **toBeTruthy()** : Valeur truthy
- ✅ **toBeFalsy()** : Valeur falsy
- ✅ **toBeNull()** : Valeur null
- ✅ **toBeUndefined()** : Valeur undefined
- ✅ **toBeGreaterThan()** : Comparaison >
- ✅ **toBeLessThan()** : Comparaison <
- ✅ **toContain()** : Contient élément/substring
- ✅ **toThrow()** : Lance exception
- ✅ **toHaveLength()** : Longueur array/string
- ✅ **toBeInstanceOf()** : Type checking
- ✅ **not** : Modifier pour inverser

### Test Organization
- ✅ **describe()** : Grouper tests en suites
- ✅ **test() / it()** : Définir tests
- ✅ **test.skip()** : Ignorer tests
- ✅ **test.only()** : Exécuter uniquement certains tests

### Hooks
- ✅ **beforeEach()** : Avant chaque test
- ✅ **afterEach()** : Après chaque test
- ✅ **beforeAll()** : Avant tous les tests
- ✅ **afterAll()** : Après tous les tests

### Reporters
- ✅ **ConsoleReporter** : Output formaté console
- ✅ **JSONReporter** : Output JSON pour CI
- ✅ **Statistics** : Passed/Failed/Skipped counts
- ✅ **Duration tracking** : Temps par test

### Advanced Features
- ✅ **Async/await support** : Tests asynchrones
- ✅ **Error details** : Stack trace et context
- ✅ **Color output** : Émojis pour status
- ✅ **Exit codes** : 0 success, 1 failure

## 🚀 Usage

### Basic Assertions

```javascript
const { expect } = require('./index');

// Égalité
expect(2 + 2).toBe(4);
expect({ a: 1 }).toEqual({ a: 1 });

// Boolean
expect(true).toBeTruthy();
expect(false).toBeFalsy();
expect(null).toBeNull();
expect(undefined).toBeUndefined();

// Comparaisons
expect(10).toBeGreaterThan(5);
expect(3).toBeLessThan(10);

// Arrays et Strings
expect([1, 2, 3]).toContain(2);
expect('hello world').toContain('world');
expect([1, 2, 3]).toHaveLength(3);
expect('hello').toHaveLength(5);

// Exceptions
expect(() => {
  throw new Error('Oops!');
}).toThrow();

expect(() => {
  throw new Error('Invalid input');
}).toThrow('Invalid');

// Not modifier
expect(5).not.toBe(10);
expect('hello').not.toContain('goodbye');
```

### Test Suites

```javascript
const { describe, test, expect } = require('./index');

describe('Calculator', () => {
  test('adds two numbers', () => {
    expect(add(2, 3)).toBe(5);
  });

  test('subtracts two numbers', () => {
    expect(subtract(10, 3)).toBe(7);
  });

  test('multiplies two numbers', () => {
    expect(multiply(4, 5)).toBe(20);
  });

  test('divides two numbers', () => {
    expect(divide(20, 4)).toBe(5);
  });

  test('throws on division by zero', () => {
    expect(() => divide(10, 0)).toThrow('Division by zero');
  });
});
```

### Hooks (Setup/Teardown)

```javascript
const { describe, test, expect, beforeEach, afterEach } = require('./index');

describe('Database Tests', () => {
  let db;

  beforeEach(() => {
    // Setup avant chaque test
    db = new Database();
    db.connect();
  });

  afterEach(() => {
    // Cleanup après chaque test
    db.disconnect();
    db = null;
  });

  test('inserts data', () => {
    db.insert({ name: 'Alice' });
    expect(db.count()).toBe(1);
  });

  test('queries data', () => {
    db.insert({ name: 'Bob' });
    const result = db.findByName('Bob');
    expect(result).toEqual({ name: 'Bob' });
  });
});
```

### beforeAll / afterAll

```javascript
const { describe, test, beforeAll, afterAll } = require('./index');

describe('Server Tests', () => {
  let server;

  beforeAll(() => {
    // Setup une fois avant tous les tests
    server = createServer();
    server.listen(3000);
  });

  afterAll(() => {
    // Cleanup une fois après tous les tests
    server.close();
  });

  test('responds to GET /', async () => {
    const res = await fetch('http://localhost:3000/');
    expect(res.status).toBe(200);
  });

  test('responds to POST /data', async () => {
    const res = await fetch('http://localhost:3000/data', {
      method: 'POST',
      body: JSON.stringify({ test: 'data' })
    });
    expect(res.status).toBe(201);
  });
});
```

### Async Tests

```javascript
const { describe, test, expect } = require('./index');

describe('Async Operations', () => {
  test('async function resolves', async () => {
    const result = await fetchData();
    expect(result).toEqual({ success: true });
  });

  test('async function with timeout', async () => {
    const result = await new Promise(resolve => {
      setTimeout(() => resolve('done'), 100);
    });
    expect(result).toBe('done');
  });

  test('promise rejects', async () => {
    expect(async () => {
      await failingOperation();
    }).toThrow('Operation failed');
  });
});
```

### Skip and Only

```javascript
const { describe, test } = require('./index');

describe('Feature Tests', () => {
  test('this test runs', () => {
    expect(true).toBe(true);
  });

  test.skip('this test is skipped', () => {
    // Won't run
    expect(false).toBe(true);
  });

  test.only('only this test runs', () => {
    // Only test that runs if .only is used
    expect(1 + 1).toBe(2);
  });
});
```

### Custom Test Runner

```javascript
const { TestRunner, ConsoleReporter } = require('./index');

const runner = new TestRunner();

// Define tests
runner.describe('Custom Suite', () => {
  runner.test('test 1', () => {
    expect(1).toBe(1);
  });

  runner.test('test 2', () => {
    expect(2).toBe(2);
  });
});

// Run tests
const results = await runner.run();

// Report results
const reporter = new ConsoleReporter();
reporter.report(results);
```

## 📊 Example Output

```bash
$ node tests.js


📦 Math Operations
  ✅ addition works (0ms)
  ✅ subtraction works (0ms)
  ✅ multiplication works (1ms)

📦 String Operations
  ✅ concatenation works (0ms)
  ✅ length check (0ms)
  ❌ contains substring
     Expected to contain "xyz", got "hello world"

📦 Array Operations
  ✅ includes element (0ms)
  ⏭️  complex operation (skipped)

📊 Summary:
  Tests:    8
  Passed:   6 ✅
  Failed:   1 ❌
  Skipped:  1 ⏭️
  Duration: 15ms

❌ Tests failed
```

## 🎯 Architecture

```
Testing Framework
├── Matchers
│   ├── actual (value to test)
│   ├── isNot (modifier flag)
│   ├── _assert(condition, message, expected)
│   └── Methods:
│       ├── toBe(), toEqual()
│       ├── toBeTruthy(), toBeFalsy()
│       ├── toBeNull(), toBeUndefined()
│       ├── toBeGreaterThan(), toBeLessThan()
│       ├── toContain(), toHaveLength()
│       ├── toThrow(), toBeInstanceOf()
│       └── not (getter)
├── TestSuite
│   ├── name
│   ├── tests[]
│   ├── hooks: beforeEach, afterEach, beforeAll, afterAll
│   └── run() → results
├── TestRunner
│   ├── suites[]
│   ├── currentSuite
│   ├── describe(name, fn)
│   ├── test(name, fn)
│   ├── skip(name, fn)
│   ├── only(name, fn)
│   └── run() → aggregated results
├── Reporters
│   ├── ConsoleReporter
│   │   └── report(results) → colored output
│   └── JSONReporter
│       └── report(results) → JSON output
└── AssertionError
    ├── message, expected, actual
    └── stack trace
```

## 🏗️ Algorithmes

### Test Execution

```javascript
async run() {
  // 1. Filter tests (skip, only)
  testsToRun = hasOnly 
    ? tests.filter(t => t.only)
    : tests.filter(t => !t.skip)
  
  // 2. Run beforeAll hooks
  for (hook of beforeAllHooks) {
    await hook()
  }
  
  // 3. Run each test
  for (test of testsToRun) {
    // beforeEach
    for (hook of beforeEachHooks) {
      await hook()
    }
    
    // Execute test
    try {
      await test.fn()
      status = 'passed'
    } catch (error) {
      status = 'failed'
    }
    
    // afterEach
    for (hook of afterEachHooks) {
      await hook()
    }
  }
  
  // 4. Run afterAll hooks
  for (hook of afterAllHooks) {
    await hook()
  }
  
  return results
}
```

**Complexité** : O(n × m)
- n = nombre de tests
- m = nombre de hooks moyens par test

### Assertion Logic

```javascript
_assert(condition, message, expected) {
  // Apply NOT modifier
  passed = isNot ? !condition : condition
  
  if (!passed) {
    throw new AssertionError(message, expected, actual)
  }
}
```

**Complexité** : O(1)

### Deep Equality (toEqual)

```javascript
toEqual(expected) {
  // JSON.stringify for deep comparison
  match = JSON.stringify(actual) === JSON.stringify(expected)
  
  _assert(match, `to equal ${expected}`)
}
```

**Complexité** : O(n) où n = taille de l'objet

## 📊 Performance

| Opération | Complexité | Notes |
|-----------|------------|-------|
| expect().toBe() | O(1) | Simple comparison |
| expect().toEqual() | O(n) | Deep comparison |
| run() single test | O(h) | h = hooks count |
| run() all tests | O(n × h) | n = tests, h = hooks |
| ConsoleReporter | O(n) | n = tests |

**Benchmark** :
- 100 tests : ~50ms
- 1,000 tests : ~500ms
- 10,000 tests : ~5s

## 🌟 Cas d'usage

### 1. Unit Testing

```javascript
const { describe, test, expect } = require('./index');

describe('StringUtils', () => {
  describe('capitalize()', () => {
    test('capitalizes first letter', () => {
      expect(capitalize('hello')).toBe('Hello');
    });

    test('handles empty string', () => {
      expect(capitalize('')).toBe('');
    });

    test('handles already capitalized', () => {
      expect(capitalize('World')).toBe('World');
    });
  });

  describe('reverse()', () => {
    test('reverses string', () => {
      expect(reverse('hello')).toBe('olleh');
    });

    test('handles palindrome', () => {
      expect(reverse('noon')).toBe('noon');
    });
  });
});
```

### 2. Integration Testing

```javascript
const { describe, test, expect, beforeAll, afterAll } = require('./index');

describe('API Integration', () => {
  let server;
  let db;

  beforeAll(async () => {
    db = await Database.connect();
    server = await startServer(3000);
  });

  afterAll(async () => {
    await server.close();
    await db.disconnect();
  });

  test('GET /users returns list', async () => {
    const res = await fetch('http://localhost:3000/users');
    const data = await res.json();
    
    expect(res.status).toBe(200);
    expect(data).toBeInstanceOf(Array);
  });

  test('POST /users creates user', async () => {
    const res = await fetch('http://localhost:3000/users', {
      method: 'POST',
      body: JSON.stringify({ name: 'Alice' })
    });
    
    expect(res.status).toBe(201);
    
    const user = await res.json();
    expect(user.name).toBe('Alice');
    expect(user.id).toBeTruthy();
  });
});
```

### 3. TDD Workflow

```javascript
const { describe, test, expect } = require('./index');

// Step 1: Write failing test
describe('Calculator.divide()', () => {
  test('divides two numbers', () => {
    const calc = new Calculator();
    expect(calc.divide(10, 2)).toBe(5);
  });

  test('throws on division by zero', () => {
    const calc = new Calculator();
    expect(() => calc.divide(10, 0)).toThrow('Division by zero');
  });
});

// Step 2: Implement minimum code to pass
class Calculator {
  divide(a, b) {
    if (b === 0) {
      throw new Error('Division by zero');
    }
    return a / b;
  }
}

// Step 3: Refactor
class Calculator {
  divide(a, b) {
    this._validateDivisor(b);
    return a / b;
  }
  
  _validateDivisor(divisor) {
    if (divisor === 0) {
      throw new Error('Division by zero');
    }
  }
}
```

### 4. CI/CD Integration

```javascript
// test-runner.js
const { TestRunner, JSONReporter } = require('./index');
const fs = require('fs');

// Load test files
require('./tests/unit.test.js');
require('./tests/integration.test.js');

// Run tests
const runner = new TestRunner();
const results = await runner.run();

// JSON output for CI
const jsonReporter = new JSONReporter();
jsonReporter.report(results);

// Save results
fs.writeFileSync(
  'test-results.json',
  JSON.stringify(results, null, 2)
);

// Exit with appropriate code
process.exit(results.totalFailed > 0 ? 1 : 0);
```

## 🎓 Comparaison avec Solutions Existantes

| Feature | Our Framework | Jest | Mocha | Jasmine |
|---------|---------------|------|-------|---------|
| Zero deps | ✅ | ❌ | ❌ | ❌ |
| Matchers | 12+ | 30+ | Via Chai | 20+ |
| Async/await | ✅ | ✅ | ✅ | ✅ |
| Hooks | ✅ | ✅ | ✅ | ✅ |
| Skip/Only | ✅ | ✅ | ✅ | ✅ |
| Reporters | 2 | Many | Many | Built-in |
| Snapshots | ❌ | ✅ | ❌ | ❌ |
| Code coverage | ❌ | ✅ | Via Istanbul | ❌ |
| Mocking | ❌ | ✅ | Via Sinon | ✅ |
| Watch mode | ❌ | ✅ | ✅ | ❌ |

**Avantages** :
- Simple et léger
- Zero dependencies
- Facile à comprendre
- Code éducatif

**Limitations** :
- Moins de matchers
- Pas de snapshots
- Pas de coverage
- Pas de mocking built-in

## 📁 Structure

```
day-26-testing-framework/
├── index.js         ← Framework complet (600+ lignes)
├── index.test.js    ← Tests auto-tests
├── package.json
└── README.md
```

## 🎉 Semaine 5 : 6/10 jours

**26 jours · 1,040+ tests · 87% complet**

---

**Prochaine étape : Jour 27 - Logger System** 📝

*"Tests are the safety net that lets you refactor fearlessly."* — Testing Wisdom
