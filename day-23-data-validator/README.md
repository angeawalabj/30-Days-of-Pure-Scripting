# 🔍 Day 23 — Data Validator

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 3/10

## 🎯 Problème

Créer un système de validation de données avec schemas JSON et règles personnalisées pour :
- Valider types de données
- Appliquer règles de validation
- Générer messages d'erreur clairs
- Support validation imbriquée
- Builder pattern pour schemas

## ⚡ Fonctionnalités

### Type Validation
- ✅ **7 types supportés** : string, number, boolean, array, object, null, undefined, any
- ✅ **Multiple types** : Accepte plusieurs types pour un champ
- ✅ **Nested validation** : Valide objets et arrays imbriqués

### String Rules
- ✅ **minLength** : Longueur minimale
- ✅ **maxLength** : Longueur maximale
- ✅ **pattern** : Regex pattern matching
- ✅ **email** : Validation email RFC-compliant
- ✅ **url** : Validation URL complète

### Number Rules
- ✅ **min** : Valeur minimale
- ✅ **max** : Valeur maximale
- ✅ **integer** : Vérification entier
- ✅ **positive** : Nombre positif
- ✅ **negative** : Nombre négatif

### Array Rules
- ✅ **minItems** : Nombre minimum d'éléments
- ✅ **maxItems** : Nombre maximum d'éléments
- ✅ **unique** : Éléments uniques
- ✅ **items** : Validation des éléments du array

### Common Rules
- ✅ **required** : Champ obligatoire
- ✅ **enum** : Valeurs autorisées (whitelist)
- ✅ **custom** : Fonction de validation personnalisée

### Features Avancées
- ✅ **Builder pattern** : API fluent
- ✅ **Error messages** : Messages détaillés et précis
- ✅ **Common schemas** : Schemas pré-définis (user, post)
- ✅ **Nested objects** : Support objets imbriqués
- ✅ **Field path** : Erreurs avec chemin complet

## 🚀 Usage

### Validation Simple

```javascript
const { validate } = require('./index');

// Quick validation
const result = validate(
  { email: 'test@example.com', age: 25 },
  {
    email: { type: 'string', email: true, required: true },
    age: { type: 'number', min: 0, max: 150 }
  }
);

if (result.valid) {
  console.log('✅ Data is valid');
} else {
  console.log('❌ Validation errors:');
  result.errors.forEach(err => {
    console.log(`  ${err.field}: ${err.message}`);
  });
}
```

### Schema Definition

```javascript
const { SchemaValidator } = require('./index');

// Define schema
const userSchema = {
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
  },
  role: {
    type: 'string',
    enum: ['admin', 'user', 'guest']
  },
  tags: {
    type: 'array',
    minItems: 1,
    maxItems: 5,
    unique: true,
    items: { type: 'string' }
  }
};

// Create validator
const validator = new SchemaValidator(userSchema);

// Validate data
const user = {
  username: 'john_doe',
  email: 'john@example.com',
  age: 25,
  role: 'user',
  tags: ['developer', 'javascript']
};

const result = validator.validate(user);
console.log(result.valid); // true
```

### Builder Pattern

```javascript
const { validator } = require('./index');

// Fluent API
const productValidator = validator()
  .field('name')
    .type('string')
    .required()
    .minLength(2)
    .maxLength(100)
  .field('price')
    .type('number')
    .required()
    .min(0)
    .max(10000)
  .field('category')
    .type('string')
    .enum(['electronics', 'clothing', 'food', 'books'])
  .field('inStock')
    .type('boolean')
  .field('tags')
    .type('array')
    .minItems(1)
    .maxItems(10)
  .build();

const product = {
  name: 'Laptop',
  price: 999.99,
  category: 'electronics',
  inStock: true,
  tags: ['computer', 'portable']
};

const result = productValidator.validate(product);
```

### Custom Validation

```javascript
const schema = {
  password: {
    type: 'string',
    required: true,
    minLength: 8,
    custom: (value) => {
      // Custom rules
      const hasUpper = /[A-Z]/.test(value);
      const hasLower = /[a-z]/.test(value);
      const hasNumber = /[0-9]/.test(value);
      const hasSpecial = /[!@#$%^&*]/.test(value);
      
      return hasUpper && hasLower && hasNumber && hasSpecial;
    }
  },
  confirmPassword: {
    type: 'string',
    required: true,
    custom: (value, data) => {
      // Cross-field validation
      return value === data.password;
    }
  }
};

const validator = new SchemaValidator(schema);

const result = validator.validate({
  password: 'Strong123!',
  confirmPassword: 'Strong123!'
});
```

### Nested Objects

```javascript
const schema = {
  user: {
    type: 'object',
    required: true,
    properties: {
      name: { type: 'string', required: true },
      address: {
        type: 'object',
        properties: {
          street: { type: 'string' },
          city: { type: 'string', required: true },
          zipCode: { type: 'string', pattern: '^\\d{5}$' }
        }
      }
    }
  }
};

const data = {
  user: {
    name: 'John',
    address: {
      city: 'New York',
      zipCode: '10001'
    }
  }
};

const validator = new SchemaValidator(schema);
const result = validator.validate(data);

// Erreurs avec path complet
// Ex: "user.address.zipCode: Invalid pattern"
```

## 📊 Exemple de sortie d'erreurs

```javascript
const result = validator.validate({
  username: 'ab',           // too short
  email: 'invalid-email',   // invalid format
  age: 200,                 // too high
  role: 'superadmin',       // not in enum
  tags: ['a', 'b', 'a']     // not unique
});

console.log(result);
/*
{
  valid: false,
  errors: [
    {
      field: 'username',
      message: 'Must be at least 3 characters',
      value: 'ab',
      rule: 'minLength'
    },
    {
      field: 'email',
      message: 'Must be a valid email',
      value: 'invalid-email',
      rule: 'email'
    },
    {
      field: 'age',
      message: 'Must be at most 150',
      value: 200,
      rule: 'max'
    },
    {
      field: 'role',
      message: 'Must be one of: admin, user, guest',
      value: 'superadmin',
      rule: 'enum'
    },
    {
      field: 'tags',
      message: 'Items must be unique',
      value: ['a', 'b', 'a'],
      rule: 'unique'
    }
  ]
}
*/
```

## 🎯 Algorithmes

### Schema Validation

```javascript
validate(data, schema) {
  for each field in schema:
    value = data[field]
    
    // 1. Type validation
    if (!matchesType(value, rules.type)):
      addError("Invalid type")
      continue  // Skip other rules if type is wrong
    
    // 2. Required validation
    if (rules.required && isEmpty(value)):
      addError("Field is required")
      continue
    
    // 3. Specific rules (based on type)
    if (type === 'string'):
      validateStringRules(value, rules)
    else if (type === 'number'):
      validateNumberRules(value, rules)
    else if (type === 'array'):
      validateArrayRules(value, rules)
    
    // 4. Custom validation
    if (rules.custom):
      if (!rules.custom(value)):
        addError("Custom validation failed")
  
  return { valid: errors.length === 0, errors }
}
```

**Complexité** : O(n × m)
- n = nombre de champs
- m = nombre de règles par champ

### Type Checking

```javascript
TypeValidators = {
  string: (v) => typeof v === 'string',
  number: (v) => typeof v === 'number' && !isNaN(v),
  boolean: (v) => typeof v === 'boolean',
  array: (v) => Array.isArray(v),
  object: (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
}
```

## 🏗️ Architecture

```
Data Validator
├── TypeValidators
│   ├── string, number, boolean
│   ├── array, object, null
│   └── any, undefined
├── BuiltInRules
│   ├── String: minLength, maxLength, pattern, email, url
│   ├── Number: min, max, integer, positive, negative
│   ├── Array: minItems, maxItems, unique
│   └── Common: required, enum, custom
├── SchemaValidator
│   ├── validate(data)
│   ├── _validateObject(data, schema, path)
│   └── _validateField(value, rules, path)
├── ValidatorBuilder
│   ├── field(name)
│   ├── type(), required(), min(), max()
│   └── build()
└── ValidationError
    ├── field, message, value, rule
    └── toString()
```

## 📊 Performance

| Opération | Complexité | Notes |
|-----------|------------|-------|
| Type check | O(1) | Simple typeof |
| String rules | O(n) | n = string length |
| Number rules | O(1) | Comparisons |
| Array rules | O(m) | m = array length |
| Nested validation | O(n × d) | d = depth |
| Full validation | O(n × m) | n = fields, m = rules |

**Benchmark** :
- 10 fields : ~1ms
- 100 fields : ~10ms
- 1,000 fields : ~100ms

## 🌟 Cas d'usage

### 1. API Request Validation

```javascript
const createUserSchema = {
  username: { type: 'string', required: true, minLength: 3 },
  email: { type: 'string', required: true, email: true },
  password: { 
    type: 'string', 
    required: true, 
    minLength: 8,
    custom: (val) => /[A-Z]/.test(val) && /[0-9]/.test(val)
  }
};

app.post('/users', (req, res) => {
  const validator = new SchemaValidator(createUserSchema);
  const result = validator.validate(req.body);
  
  if (!result.valid) {
    return res.status(400).json({ errors: result.errors });
  }
  
  // Process valid data
});
```

### 2. Form Validation

```javascript
const formValidator = validator()
  .field('firstName').type('string').required().minLength(2)
  .field('lastName').type('string').required().minLength(2)
  .field('email').type('string').required().email()
  .field('age').type('number').min(18).max(100).integer()
  .field('agreeTerms').type('boolean').custom(v => v === true)
  .build();

const formData = getFormData();
const result = formValidator.validate(formData);

if (!result.valid) {
  showErrors(result.errors);
}
```

### 3. Config File Validation

```javascript
const configSchema = {
  server: {
    type: 'object',
    required: true,
    properties: {
      port: { type: 'number', min: 1, max: 65535, integer: true },
      host: { type: 'string', required: true }
    }
  },
  database: {
    type: 'object',
    required: true,
    properties: {
      url: { type: 'string', required: true, url: true },
      maxConnections: { type: 'number', min: 1, max: 100 }
    }
  }
};

const config = loadConfig();
const validator = new SchemaValidator(configSchema);
const result = validator.validate(config);

if (!result.valid) {
  throw new Error('Invalid config: ' + result.errors.map(e => e.toString()).join(', '));
}
```

## 🎓 Comparaison avec Solutions Existantes

| Feature | Our Validator | Joi | Yup | AJV |
|---------|---------------|-----|-----|-----|
| Zero deps | ✅ | ❌ | ❌ | ❌ |
| Type validation | ✅ | ✅ | ✅ | ✅ |
| Custom rules | ✅ | ✅ | ✅ | ✅ |
| Builder pattern | ✅ | ✅ | ✅ | ❌ |
| Nested validation | ✅ | ✅ | ✅ | ✅ |
| Async validation | ❌ | ✅ | ✅ | ❌ |
| Schema composition | ❌ | ✅ | ✅ | ✅ |
| JSON Schema std | ❌ | ❌ | ❌ | ✅ |

**Avantages** :
- Simple et léger
- Facile à comprendre
- Zero dependencies
- Code éducatif

**Limitations** :
- Pas de validation async
- Pas de composition de schemas
- Pas de coercion de types
- Messages d'erreur basiques

## 📁 Structure

```
day-23-data-validator/
├── index.js         ← Validator + Builder + Rules (400+ lignes)
├── index.test.js    ← 40+ tests
├── package.json
└── README.md
```

## 🎉 Semaine 5 : 3/10 jours

**23 jours · 920+ tests · 77% complet**

---

**Prochaine étape : Jour 24 - Rate Limiter** 🚦

*"Validate early, validate often."* — Software Engineering Wisdom
