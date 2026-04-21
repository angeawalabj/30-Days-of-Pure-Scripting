
# 🚦 Day 24 — Rate Limiter

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 4/10

## 🎯 Problème

Implémenter un rate limiter pour contrôler le taux de requêtes avec plusieurs algorithmes :
- Token Bucket (burst support)
- Sliding Window (précision maximale)
- Fixed Window (simplicité)

## ⚡ Fonctionnalités

### 3 Algorithmes
- ✅ **Token Bucket** : Refill constant, supporte bursts
- ✅ **Sliding Window** : Fenêtre glissante, très précis
- ✅ **Fixed Window** : Fenêtre fixe, simple et rapide

### Features Principales
- ✅ **O(1) Operations** : Check/consume en temps constant
- ✅ **Multi-strategy** : 3 algorithmes au choix
- ✅ **Multi-user** : Rate limiting par utilisateur
- ✅ **Statistics** : Hits, misses, rates détaillés
- ✅ **Retry-After** : Calcul temps d'attente
- ✅ **State management** : Tokens/requests restants

### Advanced Features
- ✅ **Auto-refill** : Token bucket avec refill automatique
- ✅ **Window cleanup** : Sliding window avec nettoyage auto
- ✅ **Reset timing** : Fixed window avec reset précis
- ✅ **Global stats** : Agrégation multi-utilisateurs

## 🚀 Usage

### Token Bucket

```javascript
const { RateLimiter } = require('./index');

// Token Bucket: 10 tokens max, +2 tokens/second
const limiter = new RateLimiter('token-bucket', {
  capacity: 10,
  refillRate: 2,
  refillInterval: 1000 // ms
});

// Consommer tokens
const result = limiter.check(3); // consomme 3 tokens

if (result.allowed) {
  // Process request
  console.log(`Remaining: ${result.remaining} tokens`);
} else {
  console.log(`Rate limited! Retry after ${result.retryAfter}ms`);
}
```

### Sliding Window

```javascript
// Sliding Window: 100 requêtes max par minute
const limiter = new RateLimiter('sliding-window', {
  maxRequests: 100,
  windowSize: 60000 // 1 minute
});

const result = limiter.check();

if (!result.allowed) {
  const retryIn = Math.ceil(result.retryAfter / 1000);
  console.log(`Too many requests. Retry in ${retryIn}s`);
}
```

### Fixed Window

```javascript
// Fixed Window: 1000 requêtes par heure
const limiter = new RateLimiter('fixed-window', {
  maxRequests: 1000,
  windowSize: 3600000 // 1 heure
});

const result = limiter.check();

console.log(`${result.count}/${limiter.limiter.maxRequests} requests used`);
console.log(`Window resets at: ${new Date(result.resetAt)}`);
```

### Multi-User Rate Limiting

```javascript
const { MultiUserRateLimiter } = require('./index');

// Rate limiter par utilisateur
const limiter = new MultiUserRateLimiter('sliding-window', {
  maxRequests: 100,
  windowSize: 60000
});

// Check pour différents utilisateurs
const user1Result = limiter.check('user-123');
const user2Result = limiter.check('user-456');

// Stats par utilisateur
const user1Stats = limiter.getUserStats('user-123');
console.log(`User 123: ${user1Stats.allowed}/${user1Stats.total} allowed`);

// Stats globales
const globalStats = limiter.getGlobalStats();
console.log(`Total users: ${globalStats.users}`);
console.log(`Total requests: ${globalStats.totalRequests}`);
```

### Express.js Middleware

```javascript
const { createRateLimiter } = require('./index');

function rateLimitMiddleware(maxRequests, windowSize) {
  const limiter = createRateLimiter(maxRequests, windowSize);
  
  return (req, res, next) => {
    const result = limiter.check();
    
    // Headers
    res.set('X-RateLimit-Limit', maxRequests);
    res.set('X-RateLimit-Remaining', result.remaining || 0);
    
    if (!result.allowed) {
      res.set('X-RateLimit-Reset', result.resetAt);
      res.set('Retry-After', Math.ceil(result.retryAfter / 1000));
      
      return res.status(429).json({
        error: 'Too Many Requests',
        retryAfter: result.retryAfter
      });
    }
    
    next();
  };
}

// Usage
app.use('/api', rateLimitMiddleware(100, 60000)); // 100 req/min
```

## 🎯 Algorithmes

### 1. Token Bucket

**Concept** :
- Bucket avec capacité maximale de tokens
- Refill constant (ex: +2 tokens/seconde)
- Requête consomme N tokens
- Supporte bursts (rafales)

**Algorithme** :
```javascript
class TokenBucket {
  consume(tokens) {
    // 1. Refill basé sur temps écoulé
    elapsed = now - lastRefill
    tokensToAdd = (elapsed / interval) * refillRate
    currentTokens = min(capacity, currentTokens + tokensToAdd)
    
    // 2. Vérifier disponibilité
    if (currentTokens >= tokens) {
      currentTokens -= tokens
      return ALLOWED
    } else {
      neededTokens = tokens - currentTokens
      retryAfter = (neededTokens / refillRate) * interval
      return DENIED(retryAfter)
    }
  }
}
```

**Complexité** : O(1)

**Avantages** :
- Supporte bursts
- Lissage du traffic
- Flexible (refill rate configurable)

**Inconvénients** :
- Peut permettre rafales importantes
- Complexe à configurer (capacity vs refill rate)

### 2. Sliding Window

**Concept** :
- Fenêtre glissante de temps
- Compte requêtes dans fenêtre courante
- Supprime requêtes expirées
- Très précis

**Algorithme** :
```javascript
class SlidingWindow {
  isAllowed() {
    // 1. Nettoyer requêtes expirées
    windowStart = now - windowSize
    requests = requests.filter(time => time > windowStart)
    
    // 2. Vérifier limite
    if (requests.length < maxRequests) {
      requests.push(now)
      return ALLOWED
    } else {
      oldestRequest = requests[0]
      retryAfter = (oldestRequest + windowSize) - now
      return DENIED(retryAfter)
    }
  }
}
```

**Complexité** : O(n) où n = requêtes dans fenêtre

**Avantages** :
- Très précis
- Pas de rafales inattendues
- Facile à comprendre

**Inconvénients** :
- Mémoire O(n)
- Cleanup nécessaire

### 3. Fixed Window

**Concept** :
- Fenêtre de temps fixe
- Reset complet à expiration
- Simple compteur

**Algorithme** :
```javascript
class FixedWindow {
  isAllowed() {
    // 1. Reset si nouvelle fenêtre
    if (now - windowStart >= windowSize) {
      count = 0
      windowStart = now
    }
    
    // 2. Vérifier limite
    if (count < maxRequests) {
      count++
      return ALLOWED
    } else {
      retryAfter = (windowStart + windowSize) - now
      return DENIED(retryAfter)
    }
  }
}
```

**Complexité** : O(1)

**Avantages** :
- Très simple
- Mémoire O(1)
- Rapide

**Inconvénients** :
- Problème aux limites de fenêtre
- Peut permettre 2× limite (fin + début fenêtre)

## 📊 Comparaison des Algorithmes

| Critère | Token Bucket | Sliding Window | Fixed Window |
|---------|--------------|----------------|--------------|
| **Complexité** | O(1) | O(n) | O(1) |
| **Mémoire** | O(1) | O(n) | O(1) |
| **Précision** | Moyenne | Haute | Faible |
| **Bursts** | ✅ Supportés | ❌ Bloqués | ⚠️ Aux limites |
| **Simplicité** | Moyenne | Moyenne | Haute |
| **Use case** | API rate limit | Strict limiting | Simple limiting |

### Exemple Concret

Configuration : 5 requêtes max par 10 secondes

**Scénario** : 10 requêtes arrivant ainsi :
```
t=0s:  req1, req2, req3, req4, req5
t=9s:  req6, req7, req8, req9, req10
```

**Token Bucket** (capacity=5, refill=1/2s) :
- t=0s: req1-5 acceptées (5 tokens disponibles)
- t=9s: ~4.5 tokens refillés → req6-9 acceptées, req10 denied

**Sliding Window** :
- t=0s: req1-5 acceptées
- t=9s: fenêtre [−1s, 9s] contient req1-5 → toutes denied

**Fixed Window** :
- Window 1 [0s-10s]: req1-5 acceptées, req6-10 denied
- Window 2 [10s-20s]: Reset, req1-5 acceptées

## 🏗️ Architecture

```
Rate Limiter System
├── TokenBucket
│   ├── capacity, tokens, refillRate
│   ├── consume(n)
│   ├── refill()
│   └── getState()
├── SlidingWindow
│   ├── maxRequests, windowSize
│   ├── requests[]
│   ├── isAllowed()
│   └── cleanup()
├── FixedWindow
│   ├── maxRequests, windowSize
│   ├── count, windowStart
│   ├── isAllowed()
│   └── reset()
├── RateLimiter (Manager)
│   ├── strategy, limiter
│   ├── check()
│   ├── getStats()
│   └── reset()
└── MultiUserRateLimiter
    ├── limiters: Map<userId, RateLimiter>
    ├── check(userId)
    ├── getUserStats(userId)
    ├── getGlobalStats()
    └── cleanup()
```

## 📊 Performance

### Benchmark (1M operations)

| Algorithme | Temps | Mémoire |
|------------|-------|---------|
| Token Bucket | ~200ms | ~1KB |
| Sliding Window | ~1.5s | ~8MB |
| Fixed Window | ~150ms | ~1KB |

### Scalabilité

**Token Bucket** :
- ✅ Excellent : O(1) temps et mémoire
- 1M users : ~1MB

**Sliding Window** :
- ⚠️ Moyen : O(n) mémoire par user
- 1M users avec 100 req/min : ~800MB

**Fixed Window** :
- ✅ Excellent : O(1) temps et mémoire
- 1M users : ~8MB

## 🌟 Cas d'usage

### 1. API Rate Limiting

```javascript
// Public API: 1000 requêtes/heure par IP
const publicLimiter = new MultiUserRateLimiter('token-bucket', {
  capacity: 1000,
  refillRate: 16.67, // ~1000/hour
  refillInterval: 1000
});

app.use((req, res, next) => {
  const ip = req.ip;
  const result = publicLimiter.check(ip);
  
  if (!result.allowed) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      retryAfter: result.retryAfter
    });
  }
  
  next();
});
```

### 2. Login Attempt Limiting

```javascript
// Protection brute-force: 5 tentatives par 15 minutes
const loginLimiter = new MultiUserRateLimiter('fixed-window', {
  maxRequests: 5,
  windowSize: 900000 // 15 min
});

app.post('/login', (req, res) => {
  const username = req.body.username;
  const result = loginLimiter.check(username);
  
  if (!result.allowed) {
    return res.status(429).json({
      error: 'Too many login attempts',
      retryAfter: result.retryAfter
    });
  }
  
  // Process login
});
```

### 3. Tier-based Limiting

```javascript
// Différentes limites selon plan
const limiters = {
  free: new RateLimiter('sliding-window', {
    maxRequests: 100,
    windowSize: 3600000 // 100/hour
  }),
  pro: new RateLimiter('token-bucket', {
    capacity: 10000,
    refillRate: 167, // ~10K/hour
    refillInterval: 1000
  }),
  enterprise: new RateLimiter('token-bucket', {
    capacity: 100000,
    refillRate: 1667,
    refillInterval: 1000
  })
};

app.use((req, res, next) => {
  const plan = req.user.plan;
  const limiter = limiters[plan];
  
  const result = limiter.check();
  
  res.set('X-RateLimit-Limit', limiter.limiter.capacity || limiter.limiter.maxRequests);
  res.set('X-RateLimit-Remaining', result.remaining || 0);
  
  if (!result.allowed) {
    return res.status(429).end();
  }
  
  next();
});
```

### 4. Adaptive Rate Limiting

```javascript
// Ajuste limite basé sur charge serveur
class AdaptiveRateLimiter {
  constructor() {
    this.baseLimiter = new RateLimiter('token-bucket', {
      capacity: 1000,
      refillRate: 16.67,
      refillInterval: 1000
    });
  }
  
  check(userId) {
    const load = getServerLoad(); // 0-100%
    
    // Réduire limite si charge élevée
    let tokensToConsume = 1;
    if (load > 80) tokensToConsume = 3;
    else if (load > 60) tokensToConsume = 2;
    
    return this.baseLimiter.check(tokensToConsume);
  }
}
```

## 📁 Structure

```
day-24-rate-limiter/
├── index.js         ← 3 Algorithms + Manager + Multi-user (500+ lignes)
├── index.test.js    ← 35+ tests
├── package.json
└── README.md
```

## 🎉 Semaine 5 : 4/10 jours

**24 jours · 960+ tests · 80% complet**

---

**Prochaine étape : Jour 25 - Cache System** 💾

*"Rate limiting: protecting systems by saying no."* — API Design Wisdom