'use strict';

/**
 * ============================================================
 * DAY 23 — Data Validator (JSON Schema + Custom Rules)
 * ============================================================
 * Algorithme  : Schema validation + Rule engine
 * Complexité  : O(n) où n = nombre de champs
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Type Validators ─────────────────────────────────────────

const TypeValidators = {
  string: (value) => typeof value === 'string',
  number: (value) => typeof value === 'number' && !isNaN(value),
  boolean: (value) => typeof value === 'boolean',
  array: (value) => Array.isArray(value),
  object: (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
  null: (value) => value === null,
  undefined: (value) => value === undefined,
  any: () => true,
};

// ─── Built-in Rules ──────────────────────────────────────────

const BuiltInRules = {
  // String rules
  minLength: (value, min) => value.length >= min,
  maxLength: (value, max) => value.length <= max,
  pattern: (value, regex) => new RegExp(regex).test(value),
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  url: (value) => {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },
  
  // Number rules
  min: (value, min) => value >= min,
  max: (value, max) => value <= max,
  integer: (value) => Number.isInteger(value),
  positive: (value) => value > 0,
  negative: (value) => value < 0,
  
  // Array rules
  minItems: (value, min) => value.length >= min,
  maxItems: (value, max) => value.length <= max,
  unique: (value) => new Set(value).size === value.length,
  
  // Common rules
  required: (value) => value !== undefined && value !== null && value !== '',
  enum: (value, allowed) => allowed.includes(value),
  custom: (value, fn) => fn(value),
};

// ─── Validation Error ────────────────────────────────────────

class ValidationError {
  constructor(field, message, value, rule) {
    this.field = field;
    this.message = message;
    this.value = value;
    this.rule = rule;
  }

  toString() {
    return `${this.field}: ${this.message}`;
  }
}

// ─── Schema Validator ────────────────────────────────────────

class SchemaValidator {
  constructor(schema) {
    this.schema = schema;
    this.errors = [];
  }

  /**
   * Valide des données contre le schema
   */
  validate(data) {
    this.errors = [];
    this._validateObject(data, this.schema, '');
    
    return {
      valid: this.errors.length === 0,
      errors: this.errors,
    };
  }

  /**
   * Valide un objet
   */
  _validateObject(data, schema, path) {
    if (!schema || typeof schema !== 'object') {
      return;
    }

    // Vérifier chaque champ du schema
    for (const [key, rules] of Object.entries(schema)) {
      const fieldPath = path ? `${path}.${key}` : key;
      const value = data?.[key];

      this._validateField(value, rules, fieldPath);
    }
  }

  /**
   * Valide un champ
   */
  _validateField(value, rules, path) {
    // Type validation
    if (rules.type) {
      const types = Array.isArray(rules.type) ? rules.type : [rules.type];
      const validType = types.some(type => {
        const validator = TypeValidators[type];
        return validator && validator(value);
      });

      if (!validType) {
        this.errors.push(new ValidationError(
          path,
          `Expected type ${types.join(' or ')}, got ${typeof value}`,
          value,
          'type'
        ));
        return; // Stop si type invalide
      }
    }

    // Required validation
    if (rules.required && !BuiltInRules.required(value)) {
      this.errors.push(new ValidationError(
        path,
        'Field is required',
        value,
        'required'
      ));
      return;
    }

    // Skip autres validations si optionnel et absent
    if (value === undefined || value === null) {
      return;
    }

    // String rules
    if (typeof value === 'string') {
      if (rules.minLength !== undefined && !BuiltInRules.minLength(value, rules.minLength)) {
        this.errors.push(new ValidationError(
          path,
          `Must be at least ${rules.minLength} characters`,
          value,
          'minLength'
        ));
      }

      if (rules.maxLength !== undefined && !BuiltInRules.maxLength(value, rules.maxLength)) {
        this.errors.push(new ValidationError(
          path,
          `Must be at most ${rules.maxLength} characters`,
          value,
          'maxLength'
        ));
      }

      if (rules.pattern && !BuiltInRules.pattern(value, rules.pattern)) {
        this.errors.push(new ValidationError(
          path,
          `Must match pattern ${rules.pattern}`,
          value,
          'pattern'
        ));
      }

      if (rules.email && !BuiltInRules.email(value)) {
        this.errors.push(new ValidationError(
          path,
          'Must be a valid email',
          value,
          'email'
        ));
      }

      if (rules.url && !BuiltInRules.url(value)) {
        this.errors.push(new ValidationError(
          path,
          'Must be a valid URL',
          value,
          'url'
        ));
      }
    }

    // Number rules
    if (typeof value === 'number') {
      if (rules.min !== undefined && !BuiltInRules.min(value, rules.min)) {
        this.errors.push(new ValidationError(
          path,
          `Must be at least ${rules.min}`,
          value,
          'min'
        ));
      }

      if (rules.max !== undefined && !BuiltInRules.max(value, rules.max)) {
        this.errors.push(new ValidationError(
          path,
          `Must be at most ${rules.max}`,
          value,
          'max'
        ));
      }

      if (rules.integer && !BuiltInRules.integer(value)) {
        this.errors.push(new ValidationError(
          path,
          'Must be an integer',
          value,
          'integer'
        ));
      }
    }

    // Array rules
    if (Array.isArray(value)) {
      if (rules.minItems !== undefined && !BuiltInRules.minItems(value, rules.minItems)) {
        this.errors.push(new ValidationError(
          path,
          `Must have at least ${rules.minItems} items`,
          value,
          'minItems'
        ));
      }

      if (rules.maxItems !== undefined && !BuiltInRules.maxItems(value, rules.maxItems)) {
        this.errors.push(new ValidationError(
          path,
          `Must have at most ${rules.maxItems} items`,
          value,
          'maxItems'
        ));
      }

      if (rules.unique && !BuiltInRules.unique(value)) {
        this.errors.push(new ValidationError(
          path,
          'Items must be unique',
          value,
          'unique'
        ));
      }

      // Valider items du array
      if (rules.items) {
        value.forEach((item, idx) => {
          this._validateField(item, rules.items, `${path}[${idx}]`);
        });
      }
    }

    // Object rules
    if (rules.properties && typeof value === 'object' && !Array.isArray(value)) {
      this._validateObject(value, rules.properties, path);
    }

    // Enum validation
    if (rules.enum && !BuiltInRules.enum(value, rules.enum)) {
      this.errors.push(new ValidationError(
        path,
        `Must be one of: ${rules.enum.join(', ')}`,
        value,
        'enum'
      ));
    }

    // Custom validation
    if (rules.custom) {
      try {
        const valid = BuiltInRules.custom(value, rules.custom);
        if (!valid) {
          this.errors.push(new ValidationError(
            path,
            'Custom validation failed',
            value,
            'custom'
          ));
        }
      } catch (err) {
        this.errors.push(new ValidationError(
          path,
          `Custom validation error: ${err.message}`,
          value,
          'custom'
        ));
      }
    }
  }
}

// ─── Validator Builder ───────────────────────────────────────

class ValidatorBuilder {
  constructor() {
    this.schema = {};
  }

  field(name) {
    this.currentField = name;
    this.schema[name] = {};
    return this;
  }

  type(type) {
    this.schema[this.currentField].type = type;
    return this;
  }

  required() {
    this.schema[this.currentField].required = true;
    return this;
  }

  min(value) {
    this.schema[this.currentField].min = value;
    return this;
  }

  max(value) {
    this.schema[this.currentField].max = value;
    return this;
  }

  minLength(value) {
    this.schema[this.currentField].minLength = value;
    return this;
  }

  maxLength(value) {
    this.schema[this.currentField].maxLength = value;
    return this;
  }

  pattern(regex) {
    this.schema[this.currentField].pattern = regex;
    return this;
  }

  email() {
    this.schema[this.currentField].email = true;
    return this;
  }

  url() {
    this.schema[this.currentField].url = true;
    return this;
  }

  enum(values) {
    this.schema[this.currentField].enum = values;
    return this;
  }

  custom(fn) {
    this.schema[this.currentField].custom = fn;
    return this;
  }

  build() {
    return new SchemaValidator(this.schema);
  }
}

// ─── Helper Functions ────────────────────────────────────────

/**
 * Valide rapidement des données
 */
function validate(data, schema) {
  const validator = new SchemaValidator(schema);
  return validator.validate(data);
}

/**
 * Crée un builder
 */
function validator() {
  return new ValidatorBuilder();
}

// ─── Common Schemas ──────────────────────────────────────────

const CommonSchemas = {
  user: {
    username: {
      type: 'string',
      required: true,
      minLength: 3,
      maxLength: 20,
      pattern: '^[a-zA-Z0-9_]+$'
    },
    email: {
      type: 'string',
      required: true,
      email: true
    },
    age: {
      type: 'number',
      min: 0,
      max: 150,
      integer: true
    }
  },

  post: {
    title: {
      type: 'string',
      required: true,
      minLength: 1,
      maxLength: 200
    },
    content: {
      type: 'string',
      required: true,
      minLength: 10
    },
    tags: {
      type: 'array',
      maxItems: 5,
      items: { type: 'string' }
    }
  }
};

// ─── CLI ─────────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js demo
  node index.js test <type>

Commands:
  demo    Run validation examples
  test    Test specific validation

Examples:
  node index.js demo
  node index.js test user
    `);
    process.exit(0);
  }

  if (command === 'demo') {
    console.log('\n🔍 DATA VALIDATOR DEMO\n');

    // Example 1: User validation
    const userSchema = CommonSchemas.user;
    const userValidator = new SchemaValidator(userSchema);

    const validUser = {
      username: 'john_doe',
      email: 'john@example.com',
      age: 25
    };

    const invalidUser = {
      username: 'ab',
      email: 'invalid-email',
      age: 200
    };

    console.log('✅ Valid User:');
    const result1 = userValidator.validate(validUser);
    console.log(`  Valid: ${result1.valid}`);

    console.log('\n❌ Invalid User:');
    const result2 = userValidator.validate(invalidUser);
    console.log(`  Valid: ${result2.valid}`);
    console.log('  Errors:');
    result2.errors.forEach(err => {
      console.log(`    - ${err.toString()}`);
    });

    // Example 2: Builder pattern
    console.log('\n🔨 Builder Pattern:');
    const customValidator = validator()
      .field('name').type('string').required().minLength(2).maxLength(50)
      .field('price').type('number').min(0).max(1000)
      .field('category').enum(['electronics', 'clothing', 'food'])
      .build();

    const product = {
      name: 'Laptop',
      price: 999,
      category: 'electronics'
    };

    const result3 = customValidator.validate(product);
    console.log(`  Valid: ${result3.valid}`);

    console.log('');

  } else if (command === 'test') {
    const type = args[1];
    
    if (type === 'user') {
      const validator = new SchemaValidator(CommonSchemas.user);
      const user = {
        username: 'test_user',
        email: 'test@example.com',
        age: 30
      };

      const result = validator.validate(user);
      console.log(JSON.stringify(result, null, 2));
    }
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  SchemaValidator,
  ValidatorBuilder,
  ValidationError,
  validate,
  validator,
  CommonSchemas,
  TypeValidators,
  BuiltInRules,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}