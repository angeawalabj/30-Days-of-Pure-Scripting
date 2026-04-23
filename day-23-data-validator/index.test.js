'use strict';

const { SchemaValidator, validator, validate, ValidationError } = require('./index');

describe('TypeValidators', () => {
  test('valide types correctement', () => {
    const schema = { name: { type: 'string' }, age: { type: 'number' } };
    const validator = new SchemaValidator(schema);
    
    const result = validator.validate({ name: 'John', age: 30 });
    expect(result.valid).toBe(true);
  });

  test('rejette types invalides', () => {
    const schema = { age: { type: 'number' } };
    const validator = new SchemaValidator(schema);
    
    const result = validator.validate({ age: 'not a number' });
    expect(result.valid).toBe(false);
  });
});

describe('Required Validation', () => {
  test('rejette champs requis manquants', () => {
    const schema = { name: { type: 'string', required: true } };
    const validator = new SchemaValidator(schema);
    
    const result = validator.validate({});
    expect(result.valid).toBe(false);
    expect(result.errors[0].rule).toBe('required');
  });

  test('accepte champs requis présents', () => {
    const schema = { name: { type: 'string', required: true } };
    const validator = new SchemaValidator(schema);
    
    const result = validator.validate({ name: 'John' });
    expect(result.valid).toBe(true);
  });
});

describe('String Validation', () => {
  test('minLength fonctionne', () => {
    const schema = { name: { type: 'string', minLength: 3 } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ name: 'ab' }).valid).toBe(false);
    expect(validator.validate({ name: 'abc' }).valid).toBe(true);
  });

  test('maxLength fonctionne', () => {
    const schema = { name: { type: 'string', maxLength: 5 } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ name: 'abcdef' }).valid).toBe(false);
    expect(validator.validate({ name: 'abcde' }).valid).toBe(true);
  });

  test('pattern fonctionne', () => {
    const schema = { username: { type: 'string', pattern: '^[a-z]+$' } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ username: 'abc123' }).valid).toBe(false);
    expect(validator.validate({ username: 'abc' }).valid).toBe(true);
  });

  test('email fonctionne', () => {
    const schema = { email: { type: 'string', email: true } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ email: 'invalid' }).valid).toBe(false);
    expect(validator.validate({ email: 'test@example.com' }).valid).toBe(true);
  });
});

describe('Number Validation', () => {
  test('min fonctionne', () => {
    const schema = { age: { type: 'number', min: 18 } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ age: 17 }).valid).toBe(false);
    expect(validator.validate({ age: 18 }).valid).toBe(true);
  });

  test('max fonctionne', () => {
    const schema = { age: { type: 'number', max: 100 } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ age: 101 }).valid).toBe(false);
    expect(validator.validate({ age: 100 }).valid).toBe(true);
  });

  test('integer fonctionne', () => {
    const schema = { count: { type: 'number', integer: true } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ count: 3.14 }).valid).toBe(false);
    expect(validator.validate({ count: 3 }).valid).toBe(true);
  });
});

describe('Array Validation', () => {
  test('minItems fonctionne', () => {
    const schema = { tags: { type: 'array', minItems: 2 } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ tags: ['a'] }).valid).toBe(false);
    expect(validator.validate({ tags: ['a', 'b'] }).valid).toBe(true);
  });

  test('unique fonctionne', () => {
    const schema = { ids: { type: 'array', unique: true } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ ids: [1, 2, 1] }).valid).toBe(false);
    expect(validator.validate({ ids: [1, 2, 3] }).valid).toBe(true);
  });
});

describe('Enum Validation', () => {
  test('enum fonctionne', () => {
    const schema = { role: { type: 'string', enum: ['admin', 'user'] } };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ role: 'guest' }).valid).toBe(false);
    expect(validator.validate({ role: 'admin' }).valid).toBe(true);
  });
});

describe('Custom Validation', () => {
  test('custom rule fonctionne', () => {
    const schema = {
      password: {
        type: 'string',
        custom: (val) => val.length >= 8 && /[A-Z]/.test(val)
      }
    };
    const validator = new SchemaValidator(schema);
    
    expect(validator.validate({ password: 'weak' }).valid).toBe(false);
    expect(validator.validate({ password: 'Strong123' }).valid).toBe(true);
  });
});

describe('ValidatorBuilder', () => {
  test('builder pattern fonctionne', () => {
    const v = validator()
      .field('name').type('string').required()
      .field('age').type('number').min(0)
      .build();
    
    const result = v.validate({ name: 'John', age: 30 });
    expect(result.valid).toBe(true);
  });
});

describe('Helper Functions', () => {
  test('validate() helper fonctionne', () => {
    const result = validate(
      { name: 'John' },
      { name: { type: 'string', required: true } }
    );
    
    expect(result.valid).toBe(true);
  });
});