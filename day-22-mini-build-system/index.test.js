'use strict';

const { BuildSystem, Task, DependencyGraph, cleanTask } = require('./index');
const fs = require('fs');
const path = require('path');

describe('Task', () => {
  test('créé tâche avec config', () => {
    const task = new Task('test', {
      description: 'Test task',
      action: () => {}
    });

    expect(task.name).toBe('test');
    expect(task.description).toBe('Test task');
    expect(task.status).toBe('pending');
  });

  test('exécute action function', async () => {
    let executed = false;
    const task = new Task('test', {
      action: () => { executed = true; }
    });

    await task.run({});
    expect(executed).toBe(true);
    expect(task.status).toBe('success');
  });

  test('mesure durée', async () => {
    const task = new Task('test', {
      action: () => new Promise(r => setTimeout(r, 50))
    });

    await task.run({});
    expect(task.getDuration()).toBeGreaterThan(40);
  });
});

describe('DependencyGraph', () => {
  test('ajoute tâches', () => {
    const graph = new DependencyGraph();
    const task = new Task('test', { action: () => {} });

    graph.addTask(task);
    expect(graph.nodes.has('test')).toBe(true);
  });

  test('tri topologique simple', () => {
    const graph = new DependencyGraph();
    
    graph.addTask(new Task('a', { action: () => {} }));
    graph.addTask(new Task('b', { dependencies: ['a'], action: () => {} }));
    graph.addTask(new Task('c', { dependencies: ['b'], action: () => {} }));

    const sorted = graph.topologicalSort();
    
    expect(sorted.indexOf('a')).toBeLessThan(sorted.indexOf('b'));
    expect(sorted.indexOf('b')).toBeLessThan(sorted.indexOf('c'));
  });

  test('détecte cycles', () => {
    const graph = new DependencyGraph();
    
    graph.addTask(new Task('a', { dependencies: ['b'], action: () => {} }));
    graph.addTask(new Task('b', { dependencies: ['a'], action: () => {} }));

    const cycle = graph.detectCycles();
    expect(cycle).not.toBeNull();
    expect(cycle).toContain('a');
    expect(cycle).toContain('b');
  });
});

describe('BuildSystem', () => {
  test('définit tâches', () => {
    const build = new BuildSystem();
    
    build.task('test', { action: () => {} });
    
    expect(build.tasks.has('test')).toBe(true);
  });

  test('exécute tâches dans ordre', async () => {
    const build = new BuildSystem();
    const order = [];

    build.task('a', { action: () => order.push('a') });
    build.task('b', { dependencies: ['a'], action: () => order.push('b') });

    await build.run('b');

    expect(order).toEqual(['a', 'b']);
  });

  test('partage context entre tâches', async () => {
    const build = new BuildSystem();

    build.task('set', {
      action: (ctx) => { ctx.value = 42; }
    });

    build.task('get', {
      dependencies: ['set'],
      action: (ctx) => { 
        expect(ctx.value).toBe(42);
      }
    });

    await build.run('get');
  });

  test('lance erreur si tâche échoue', async () => {
    const build = new BuildSystem();

    build.task('fail', {
      action: () => { throw new Error('Failed'); }
    });

    await expect(build.run('fail')).rejects.toThrow();
  });
});

describe('cleanTask', () => {
  test('supprime dossiers', async () => {
    const testDir = './test-clean';
    fs.mkdirSync(testDir);

    const task = cleanTask([testDir]);
    await task();

    expect(fs.existsSync(testDir)).toBe(false);
  });
});