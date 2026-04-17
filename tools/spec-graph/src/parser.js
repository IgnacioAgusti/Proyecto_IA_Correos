import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { glob } from 'glob';

/**
 * Parse all spec files from a directory, extracting YAML frontmatter.
 * @param {string} specsDir - Absolute path to the specs/ directory
 * @returns {Array<object>} Array of parsed spec objects
 */
export async function parseAllSpecs(specsDir) {
  const pattern = path.join(specsDir, '**/*.md').replace(/\\/g, '/');
  const files = await glob(pattern, { nodir: true });

  const specs = [];

  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const parsed = matter(content);

      // Skip files without frontmatter or without an id
      if (!parsed.data || !parsed.data.id) continue;

      specs.push({
        id: parsed.data.id,
        type: parsed.data.type || 'unknown',
        layer: parsed.data.layer || 'unknown',
        title: parsed.data.title || parsed.data.id,
        status: parsed.data.status || 'draft',
        confidence: parsed.data.confidence || 'low',
        version: parsed.data.version || '0.0.0',
        owner: parsed.data.owner || 'unassigned',
        domain: parsed.data.domain || 'general',
        tags: parsed.data.tags || [],
        dependencies: (parsed.data.dependencies || []).map(dep => ({
          id: dep.id,
          type: dep.type || 'unknown'
        })),
        filePath: path.relative(specsDir, filePath).replace(/\\/g, '/'),
        absolutePath: filePath,
        bodyLength: parsed.content.length,
        hasSymptoms: parsed.content.includes('## Symptoms'),
        hasRootCause: parsed.content.includes('## Root Cause'),
        hasSteps: parsed.content.includes('## Steps'),
        hasValidation: parsed.content.includes('## Validation'),
        hasRollback: parsed.content.includes('## Rollback'),
        hasAcceptanceCriteria: parsed.content.includes('## Acceptance Criteria'),
      });
    } catch (err) {
      // Skip files that can't be parsed
    }
  }

  return specs;
}

/**
 * Build an adjacency structure from parsed specs.
 * @param {Array<object>} specs
 * @returns {object} { nodes, edges, specMap }
 */
export function buildGraph(specs) {
  const specMap = new Map();
  specs.forEach(s => specMap.set(s.id, s));

  const edges = [];

  for (const spec of specs) {
    for (const dep of spec.dependencies) {
      edges.push({
        source: spec.id,
        target: dep.id,
        relation: dep.type
      });
    }
  }

  return {
    nodes: specs,
    edges,
    specMap
  };
}

/**
 * Get transitive context for a spec up to a given depth.
 */
export function getContext(graph, specId, depth = 2) {
  const visited = new Set();
  const queue = [{ id: specId, d: 0 }];
  const result = [];

  while (queue.length > 0) {
    const { id, d } = queue.shift();
    if (visited.has(id) || d > depth) continue;
    visited.add(id);

    const spec = graph.specMap.get(id);
    if (spec) result.push({ ...spec, depth: d });

    // Follow outgoing edges
    for (const edge of graph.edges) {
      if (edge.source === id && !visited.has(edge.target)) {
        queue.push({ id: edge.target, d: d + 1 });
      }
      if (edge.target === id && !visited.has(edge.source)) {
        queue.push({ id: edge.source, d: d + 1 });
      }
    }
  }

  return result;
}

/**
 * Get transitive impact of a spec (what depends on it).
 */
export function getImpact(graph, specId) {
  const visited = new Set();
  const queue = [specId];
  const result = [];

  while (queue.length > 0) {
    const id = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);

    // Find edges where this spec is a target (something depends on it)
    for (const edge of graph.edges) {
      if (edge.target === id && !visited.has(edge.source)) {
        const spec = graph.specMap.get(edge.source);
        if (spec) result.push({ ...spec, relation: edge.relation });
        queue.push(edge.source);
      }
    }
  }

  return result;
}

/**
 * Find orphan specs (no incoming or outgoing edges).
 */
export function findOrphans(graph) {
  const connected = new Set();
  for (const edge of graph.edges) {
    connected.add(edge.source);
    connected.add(edge.target);
  }
  return graph.nodes.filter(n => !connected.has(n.id));
}
