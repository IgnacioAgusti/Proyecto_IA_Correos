#!/usr/bin/env node

import { Command } from 'commander';
import path from 'path';
import fs from 'fs';
import chalk from 'chalk';
import { parseAllSpecs, buildGraph, getContext, getImpact, findOrphans } from '../src/parser.js';
import { generateHTML } from '../src/html-template.js';

const program = new Command();

// Resolve specs directory
function resolveSpecsDir(options) {
  const specsDir = options.specsDir
    ? path.resolve(options.specsDir)
    : path.resolve(process.cwd(), 'specs');

  if (!fs.existsSync(specsDir)) {
    console.error(chalk.red(`✗ Specs directory not found: ${specsDir}`));
    process.exit(1);
  }
  return specsDir;
}

program
  .name('spec-graph')
  .description('KDD Spec Graph — Validate, navigate, and visualize the knowledge graph')
  .version('1.0.0')
  .option('-d, --specs-dir <path>', 'Path to specs/ directory');

// ─── VALIDATE ───
program
  .command('validate')
  .description('Validate graph integrity: broken references, missing fields, structural issues')
  .action(async (_, cmd) => {
    const specsDir = resolveSpecsDir(cmd.optsWithGlobals());
    const specs = await parseAllSpecs(specsDir);
    const graph = buildGraph(specs);
    let errors = 0;
    let warnings = 0;

    console.log(chalk.bold('\n  Spec Graph — Validate\n'));

    // Check broken references
    for (const edge of graph.edges) {
      if (!graph.specMap.has(edge.target)) {
        console.log(chalk.red(`  ✗ Broken reference: ${edge.source} → ${edge.target} (${edge.relation})`));
        errors++;
      }
    }

    // Check required fields
    for (const spec of specs) {
      if (!spec.title || spec.title === spec.id) {
        console.log(chalk.yellow(`  ⚠ Missing title: ${spec.id}`));
        warnings++;
      }
      if (spec.status === 'unknown') {
        console.log(chalk.yellow(`  ⚠ Missing status: ${spec.id}`));
        warnings++;
      }

      // Type-specific checks
      if (spec.id.startsWith('OPS-KE')) {
        if (!spec.hasSymptoms) { console.log(chalk.yellow(`  ⚠ OPS-KE missing "Symptoms" section: ${spec.id}`)); warnings++; }
        if (!spec.hasRootCause) { console.log(chalk.yellow(`  ⚠ OPS-KE missing "Root Cause" section: ${spec.id}`)); warnings++; }
      }
      if (spec.id.startsWith('OPS-RUN')) {
        if (!spec.hasSteps) { console.log(chalk.yellow(`  ⚠ OPS-RUN missing "Steps" section: ${spec.id}`)); warnings++; }
        if (!spec.hasValidation) { console.log(chalk.yellow(`  ⚠ OPS-RUN missing "Validation" section: ${spec.id}`)); warnings++; }
        if (!spec.hasRollback) { console.log(chalk.yellow(`  ⚠ OPS-RUN missing "Rollback" section: ${spec.id}`)); warnings++; }
      }
    }

    // Summary
    console.log('');
    if (errors === 0 && warnings === 0) {
      console.log(chalk.green('  ✓ Graph is valid. No errors or warnings.\n'));
    } else {
      if (errors > 0) console.log(chalk.red(`  ${errors} error(s)`));
      if (warnings > 0) console.log(chalk.yellow(`  ${warnings} warning(s)`));
      console.log('');
    }

    process.exit(errors > 0 ? 1 : 0);
  });

// ─── STATS ───
program
  .command('stats')
  .description('Display graph statistics')
  .action(async (_, cmd) => {
    const specsDir = resolveSpecsDir(cmd.optsWithGlobals());
    const specs = await parseAllSpecs(specsDir);
    const graph = buildGraph(specs);

    console.log(chalk.bold('\n  Spec Graph — Statistics\n'));
    console.log(`  Total specs:  ${chalk.cyan(specs.length)}`);
    console.log(`  Total edges:  ${chalk.cyan(graph.edges.length)}`);

    // By prefix
    const prefixes = {};
    specs.forEach(s => {
      let prefix = s.id.split('-').slice(0, 2).join('-');
      if (s.id.startsWith('OPS-KE')) prefix = 'OPS-KE';
      if (s.id.startsWith('OPS-RUN')) prefix = 'OPS-RUN';
      prefixes[prefix] = (prefixes[prefix] || 0) + 1;
    });
    console.log(chalk.bold('\n  By type:'));
    for (const [k, v] of Object.entries(prefixes).sort()) {
      const bar = '█'.repeat(v * 3);
      console.log(`    ${k.padEnd(12)} ${chalk.cyan(String(v).padStart(2))} ${chalk.dim(bar)}`);
    }

    // By status
    const statuses = {};
    specs.forEach(s => { statuses[s.status] = (statuses[s.status] || 0) + 1; });
    console.log(chalk.bold('\n  By status:'));
    for (const [k, v] of Object.entries(statuses).sort()) {
      console.log(`    ${k.padEnd(12)} ${chalk.cyan(v)}`);
    }

    // By confidence
    const confs = {};
    specs.forEach(s => { confs[s.confidence] = (confs[s.confidence] || 0) + 1; });
    console.log(chalk.bold('\n  By confidence:'));
    for (const [k, v] of Object.entries(confs).sort()) {
      const color = k === 'high' ? chalk.green : k === 'medium' ? chalk.yellow : chalk.red;
      console.log(`    ${k.padEnd(12)} ${color(v)}`);
    }

    // Orphans
    const orphans = findOrphans(graph);
    if (orphans.length > 0) {
      console.log(chalk.bold('\n  Orphans (no connections):'));
      orphans.forEach(o => console.log(`    ${chalk.yellow(o.id)}`));
    }

    console.log('');
  });

// ─── BUILD ───
program
  .command('build')
  .description('Generate interactive HTML visualization')
  .option('--html', 'Output as HTML (default)')
  .option('-o, --output <path>', 'Output file path', 'spec-graph.html')
  .action(async (opts, cmd) => {
    const specsDir = resolveSpecsDir(cmd.optsWithGlobals());
    const specs = await parseAllSpecs(specsDir);
    const graph = buildGraph(specs);

    const html = generateHTML(graph);
    const outputPath = path.resolve(process.cwd(), opts.output);
    fs.writeFileSync(outputPath, html, 'utf-8');

    console.log(chalk.bold('\n  Spec Graph — Build\n'));
    console.log(`  ${chalk.green('✓')} Generated: ${chalk.cyan(outputPath)}`);
    console.log(`  ${chalk.dim(`  ${specs.length} nodes, ${graph.edges.length} edges`)}\n`);
  });

// ─── CONTEXT ───
program
  .command('context <specId>')
  .description('Get transitive context for a spec')
  .option('--depth <n>', 'Traversal depth', '2')
  .action(async (specId, opts, cmd) => {
    const specsDir = resolveSpecsDir(cmd.optsWithGlobals());
    const specs = await parseAllSpecs(specsDir);
    const graph = buildGraph(specs);

    if (!graph.specMap.has(specId)) {
      console.error(chalk.red(`\n  ✗ Spec not found: ${specId}\n`));
      process.exit(1);
    }

    const context = getContext(graph, specId, parseInt(opts.depth));

    console.log(chalk.bold(`\n  Context for ${chalk.cyan(specId)} (depth=${opts.depth})\n`));
    for (const c of context) {
      const indent = '  '.repeat(c.depth + 1);
      const color = c.depth === 0 ? chalk.cyan : c.depth === 1 ? chalk.white : chalk.dim;
      console.log(`${indent}${color(c.id)} — ${c.title}`);
    }
    console.log('');
  });

// ─── IMPACT ───
program
  .command('impact <specId>')
  .description('Show what specs depend on this one')
  .action(async (specId, _, cmd) => {
    const specsDir = resolveSpecsDir(cmd.optsWithGlobals());
    const specs = await parseAllSpecs(specsDir);
    const graph = buildGraph(specs);

    if (!graph.specMap.has(specId)) {
      console.error(chalk.red(`\n  ✗ Spec not found: ${specId}\n`));
      process.exit(1);
    }

    const impacted = getImpact(graph, specId);

    console.log(chalk.bold(`\n  Impact analysis for ${chalk.cyan(specId)}\n`));
    if (impacted.length === 0) {
      console.log(chalk.dim('    No specs depend on this one.\n'));
    } else {
      for (const s of impacted) {
        console.log(`    ${chalk.yellow(s.id)} (${s.relation}) — ${s.title}`);
      }
      console.log(`\n  ${chalk.yellow(impacted.length)} spec(s) impacted.\n`);
    }
  });

// ─── ORPHANS ───
program
  .command('orphans')
  .description('Find specs with no connections')
  .action(async (_, cmd) => {
    const specsDir = resolveSpecsDir(cmd.optsWithGlobals());
    const specs = await parseAllSpecs(specsDir);
    const graph = buildGraph(specs);
    const orphans = findOrphans(graph);

    console.log(chalk.bold('\n  Spec Graph — Orphans\n'));
    if (orphans.length === 0) {
      console.log(chalk.green('  ✓ No orphans. All specs are connected.\n'));
    } else {
      for (const o of orphans) {
        console.log(`    ${chalk.yellow(o.id)} — ${o.title} (${o.filePath})`);
      }
      console.log(`\n  ${chalk.yellow(orphans.length)} orphan(s) found.\n`);
    }
  });

program.parse();
