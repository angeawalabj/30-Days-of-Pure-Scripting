'use strict';

/**
 * ============================================================
 * DAY 24 — Rate Limiter (Token Bucket + Sliding Window)
 * ============================================================
 * Algorithme  : Token Bucket, Sliding Window, Fixed Window
 * Complexité  : O(1) par requête
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Token Bucket Algorithm ──────────────────────────────────

class TokenBucket {
  constructor(capacity, refillRate, refillInterval = 1000) {
    this.capacity = capacity;           // Max tokens
    this.tokens = capacity;             // Current tokens
    this.refillRate = refillRate;       // Tokens per interval
    this.refillInterval = refillInterval; // ms
    this.lastRefill = Date.now();
  }

  /**
   * Tente de consommer N tokens
   */
  consume(tokens = 1) {
    this.refill();

    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return {
        allowed: true,
        remaining: this.tokens,
        retryAfter: null
      };
    }

    // Calculer temps d'attente
    const needed = tokens - this.tokens;
    const retryAfter = Math.ceil((needed / this.refillRate) * this.refillInterval);

    return {
      allowed: false,
      remaining: this.tokens,
      retryAfter
    };
  }

  /**
   * Refill tokens basé sur temps écoulé
   */
  refill() {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const intervals = Math.floor(elapsed / this.refillInterval);

    if (intervals > 0) {
      const tokensToAdd = intervals * this.refillRate;
      this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
      this.lastRefill = now;
    }
  }

  /**
   * Obtient état actuel
   */
  getState() {
    this.refill();
    return {
      tokens: this.tokens,
      capacity: this.capacity,
      percentage: (this.tokens / this.capacity * 100).toFixed(1) + '%'
    };
  }

  /**
   * Reset le bucket
   */
  reset() {
    this.tokens = this.capacity;
    this.lastRefill = Date.now();
  }
}

// ─── Sliding Window Algorithm ────────────────────────────────

class SlidingWindow {
  constructor(maxRequests, windowSize) {
    this.maxRequests = maxRequests;    // Max requests in window
    this.windowSize = windowSize;      // Window size in ms
    this.requests = [];                // Timestamps of requests
  }

  /**
   * Vérifie si requête est permise
   */
  isAllowed() {
    const now = Date.now();
    const windowStart = now - this.windowSize;

    // Supprimer requêtes hors fenêtre
    this.requests = this.requests.filter(time => time > windowStart);

    if (this.requests.length < this.maxRequests) {
      this.requests.push(now);
      return {
        allowed: true,
        count: this.requests.length,
        remaining: this.maxRequests - this.requests.length,
        resetAt: this.requests[0] + this.windowSize
      };
    }

    // Calculer temps avant reset
    const oldestRequest = this.requests[0];
    const resetAt = oldestRequest + this.windowSize;
    const retryAfter = resetAt - now;

    return {
      allowed: false,
      count: this.requests.length,
      remaining: 0,
      retryAfter,
      resetAt
    };
  }

  /**
   * Obtient état actuel
   */
  getState() {
    const now = Date.now();
    const windowStart = now - this.windowSize;
    
    // Clean old requests
    this.requests = this.requests.filter(time => time > windowStart);

    return {
      count: this.requests.length,
      max: this.maxRequests,
      remaining: this.maxRequests - this.requests.length,
      percentage: (this.requests.length / this.maxRequests * 100).toFixed(1) + '%'
    };
  }

  /**
   * Reset la fenêtre
   */
  reset() {
    this.requests = [];
  }
}

// ─── Fixed Window Algorithm ──────────────────────────────────

class FixedWindow {
  constructor(maxRequests, windowSize) {
    this.maxRequests = maxRequests;
    this.windowSize = windowSize;
    this.count = 0;
    this.windowStart = Date.now();
  }

  /**
   * Vérifie si requête est permise
   */
  isAllowed() {
    const now = Date.now();

    // Reset si nouvelle fenêtre
    if (now - this.windowStart >= this.windowSize) {
      this.count = 0;
      this.windowStart = now;
    }

    if (this.count < this.maxRequests) {
      this.count++;
      return {
        allowed: true,
        count: this.count,
        remaining: this.maxRequests - this.count,
        resetAt: this.windowStart + this.windowSize
      };
    }

    const resetAt = this.windowStart + this.windowSize;
    const retryAfter = resetAt - now;

    return {
      allowed: false,
      count: this.count,
      remaining: 0,
      retryAfter,
      resetAt
    };
  }

  /**
   * Obtient état actuel
   */
  getState() {
    return {
      count: this.count,
      max: this.maxRequests,
      remaining: this.maxRequests - this.count,
      windowStart: this.windowStart,
      windowEnd: this.windowStart + this.windowSize
    };
  }

  /**
   * Reset la fenêtre
   */
  reset() {
    this.count = 0;
    this.windowStart = Date.now();
  }
}

// ─── Rate Limiter Manager ────────────────────────────────────

class RateLimiter {
  constructor(strategy, config) {
    this.strategy = strategy;
    
    switch (strategy) {
      case 'token-bucket':
        this.limiter = new TokenBucket(
          config.capacity,
          config.refillRate,
          config.refillInterval
        );
        break;
      
      case 'sliding-window':
        this.limiter = new SlidingWindow(
          config.maxRequests,
          config.windowSize
        );
        break;
      
      case 'fixed-window':
        this.limiter = new FixedWindow(
          config.maxRequests,
          config.windowSize
        );
        break;
      
      default:
        throw new Error(`Unknown strategy: ${strategy}`);
    }

    this.stats = {
      allowed: 0,
      denied: 0,
      total: 0
    };
  }

  /**
   * Vérifie si requête est permise
   */
  check(tokens = 1) {
    this.stats.total++;

    let result;
    
    if (this.strategy === 'token-bucket') {
      result = this.limiter.consume(tokens);
    } else {
      result = this.limiter.isAllowed();
    }

    if (result.allowed) {
      this.stats.allowed++;
    } else {
      this.stats.denied++;
    }

    return result;
  }

  /**
   * Obtient statistiques
   */
  getStats() {
    return {
      ...this.stats,
      allowRate: this.stats.total > 0 
        ? (this.stats.allowed / this.stats.total * 100).toFixed(1) + '%'
        : '0%',
      denyRate: this.stats.total > 0
        ? (this.stats.denied / this.stats.total * 100).toFixed(1) + '%'
        : '0%',
      state: this.limiter.getState()
    };
  }

  /**
   * Reset le limiter
   */
  reset() {
    this.limiter.reset();
    this.stats = { allowed: 0, denied: 0, total: 0 };
  }
}

// ─── Multi-User Rate Limiter ─────────────────────────────────

class MultiUserRateLimiter {
  constructor(strategy, config) {
    this.strategy = strategy;
    this.config = config;
    this.limiters = new Map(); // userId → RateLimiter
  }

  /**
   * Obtient limiter pour un user
   */
  getLimiter(userId) {
    if (!this.limiters.has(userId)) {
      this.limiters.set(
        userId,
        new RateLimiter(this.strategy, this.config)
      );
    }
    return this.limiters.get(userId);
  }

  /**
   * Vérifie requête pour un user
   */
  check(userId, tokens = 1) {
    const limiter = this.getLimiter(userId);
    return limiter.check(tokens);
  }

  /**
   * Obtient stats pour un user
   */
  getUserStats(userId) {
    const limiter = this.limiters.get(userId);
    return limiter ? limiter.getStats() : null;
  }

  /**
   * Obtient stats globales
   */
  getGlobalStats() {
    const stats = {
      users: this.limiters.size,
      totalAllowed: 0,
      totalDenied: 0,
      totalRequests: 0
    };

    for (const limiter of this.limiters.values()) {
      const userStats = limiter.getStats();
      stats.totalAllowed += userStats.allowed;
      stats.totalDenied += userStats.denied;
      stats.totalRequests += userStats.total;
    }

    return stats;
  }

  /**
   * Cleanup limiters inactifs
   */
  cleanup(maxAge = 3600000) { // 1 hour
    const now = Date.now();
    for (const [userId, limiter] of this.limiters) {
      const state = limiter.limiter.getState();
      // Si aucune requête récente, supprimer
      if (state.count === 0) {
        this.limiters.delete(userId);
      }
    }
  }
}

// ─── Helper Functions ────────────────────────────────────────

/**
 * Crée un rate limiter simple
 */
function createRateLimiter(maxRequests, windowSize) {
  return new RateLimiter('sliding-window', { maxRequests, windowSize });
}

/**
 * Format temps en string lisible
 */
function formatTime(ms) {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}min`;
}

// ─── CLI Demo ────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js demo <strategy>

Strategies:
  token-bucket    Token Bucket algorithm
  sliding-window  Sliding Window algorithm
  fixed-window    Fixed Window algorithm

Examples:
  node index.js demo token-bucket
  node index.js demo sliding-window
    `);
    process.exit(0);
  }

  if (command === 'demo') {
    const strategy = args[1] || 'token-bucket';

    console.log(`\n🚦 RATE LIMITER DEMO (${strategy})\n`);

    let limiter;

    if (strategy === 'token-bucket') {
      limiter = new RateLimiter('token-bucket', {
        capacity: 10,
        refillRate: 2,
        refillInterval: 1000
      });
      console.log('Config: 10 tokens max, +2 tokens/second\n');

    } else if (strategy === 'sliding-window') {
      limiter = new RateLimiter('sliding-window', {
        maxRequests: 5,
        windowSize: 10000
      });
      console.log('Config: 5 requests max per 10 seconds\n');

    } else if (strategy === 'fixed-window') {
      limiter = new RateLimiter('fixed-window', {
        maxRequests: 5,
        windowSize: 10000
      });
      console.log('Config: 5 requests max per 10-second window\n');
    }

    // Simuler requêtes
    for (let i = 1; i <= 8; i++) {
      const result = limiter.check();
      
      const status = result.allowed ? '✅' : '❌';
      console.log(`Request ${i}: ${status} ${result.allowed ? 'ALLOWED' : 'DENIED'}`);
      
      if (!result.allowed && result.retryAfter) {
        console.log(`  Retry after: ${formatTime(result.retryAfter)}`);
      }
      
      if (result.remaining !== undefined) {
        console.log(`  Remaining: ${result.remaining}`);
      }

      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log('\n📊 Statistics:');
    const stats = limiter.getStats();
    console.log(`  Total: ${stats.total}`);
    console.log(`  Allowed: ${stats.allowed} (${stats.allowRate})`);
    console.log(`  Denied: ${stats.denied} (${stats.denyRate})`);
    console.log('');
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  TokenBucket,
  SlidingWindow,
  FixedWindow,
  RateLimiter,
  MultiUserRateLimiter,
  createRateLimiter,
  formatTime,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}