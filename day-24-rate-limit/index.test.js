'use strict';

const { TokenBucket, SlidingWindow, FixedWindow, RateLimiter } = require('./index');

describe('TokenBucket', () => {
  test('consomme tokens', () => {
    const bucket = new TokenBucket(10, 1, 1000);
    
    const result = bucket.consume(5);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(5);
  });

  test('refuse si pas assez tokens', () => {
    const bucket = new TokenBucket(10, 1, 1000);
    bucket.consume(10);
    
    const result = bucket.consume(5);
    expect(result.allowed).toBe(false);
  });

  test('refill tokens', (done) => {
    const bucket = new TokenBucket(10, 5, 100);
    bucket.consume(10);
    
    setTimeout(() => {
      const state = bucket.getState();
      expect(state.tokens).toBeGreaterThan(0);
      done();
    }, 150);
  });

  test('reset fonctionne', () => {
    const bucket = new TokenBucket(10, 1, 1000);
    bucket.consume(5);
    bucket.reset();
    
    const state = bucket.getState();
    expect(state.tokens).toBe(10);
  });
});

describe('SlidingWindow', () => {
  test('permet requêtes dans limite', () => {
    const window = new SlidingWindow(5, 1000);
    
    for (let i = 0; i < 5; i++) {
      const result = window.isAllowed();
      expect(result.allowed).toBe(true);
    }
  });

  test('refuse au-delà de limite', () => {
    const window = new SlidingWindow(3, 1000);
    
    window.isAllowed();
    window.isAllowed();
    window.isAllowed();
    
    const result = window.isAllowed();
    expect(result.allowed).toBe(false);
  });

  test('reset après fenêtre', (done) => {
    const window = new SlidingWindow(2, 100);
    
    window.isAllowed();
    window.isAllowed();
    
    setTimeout(() => {
      const result = window.isAllowed();
      expect(result.allowed).toBe(true);
      done();
    }, 150);
  });
});

describe('FixedWindow', () => {
  test('compte requêtes correctement', () => {
    const window = new FixedWindow(5, 1000);
    
    window.isAllowed();
    window.isAllowed();
    
    const state = window.getState();
    expect(state.count).toBe(2);
  });

  test('reset fenêtre après expiration', (done) => {
    const window = new FixedWindow(2, 100);
    
    window.isAllowed();
    window.isAllowed();
    
    setTimeout(() => {
      const result = window.isAllowed();
      expect(result.allowed).toBe(true);
      expect(window.count).toBe(1);
      done();
    }, 150);
  });
});

describe('RateLimiter', () => {
  test('initialise avec token-bucket', () => {
    const limiter = new RateLimiter('token-bucket', {
      capacity: 10,
      refillRate: 1,
      refillInterval: 1000
    });
    
    expect(limiter.strategy).toBe('token-bucket');
  });

  test('track statistics', () => {
    const limiter = new RateLimiter('sliding-window', {
      maxRequests: 3,
      windowSize: 1000
    });
    
    limiter.check();
    limiter.check();
    limiter.check();
    limiter.check(); // denied
    
    const stats = limiter.getStats();
    expect(stats.allowed).toBe(3);
    expect(stats.denied).toBe(1);
  });

  test('reset stats', () => {
    const limiter = new RateLimiter('fixed-window', {
      maxRequests: 5,
      windowSize: 1000
    });
    
    limiter.check();
    limiter.check();
    limiter.reset();
    
    const stats = limiter.getStats();
    expect(stats.total).toBe(0);
  });
});