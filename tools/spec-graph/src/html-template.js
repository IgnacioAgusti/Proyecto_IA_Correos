/**
 * Generates a standalone HTML file with an interactive D3.js force-directed graph.
 */
export function generateHTML(graph) {
  const nodesJSON = JSON.stringify(graph.nodes.map(n => ({
    id: n.id,
    title: n.title,
    type: n.type,
    layer: n.layer,
    status: n.status,
    confidence: n.confidence,
    version: n.version,
    tags: n.tags,
    filePath: n.filePath,
    depsCount: n.dependencies.length
  })));

  const edgesJSON = JSON.stringify(graph.edges.map(e => ({
    source: e.source,
    target: e.target,
    relation: e.relation
  })));

  // Stats
  const totalSpecs = graph.nodes.length;
  const byType = {};
  const byStatus = {};
  const byConfidence = {};
  graph.nodes.forEach(n => {
    byType[n.layer] = (byType[n.layer] || 0) + 1;
    byStatus[n.status] = (byStatus[n.status] || 0) + 1;
    byConfidence[n.confidence] = (byConfidence[n.confidence] || 0) + 1;
  });

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Spec Graph — Lectura de Correos</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: 'Inter', -apple-system, sans-serif;
      background: #0a0e17;
      color: #c9d1d9;
      overflow: hidden;
      height: 100vh;
    }

    /* ─── Top Bar ─── */
    .topbar {
      position: fixed; top: 0; left: 0; right: 0;
      height: 56px;
      background: linear-gradient(135deg, #0d1321 0%, #151d2e 100%);
      border-bottom: 1px solid rgba(88, 166, 255, 0.12);
      display: flex; align-items: center;
      padding: 0 24px;
      z-index: 100;
      backdrop-filter: blur(12px);
    }
    .topbar-logo {
      display: flex; align-items: center; gap: 10px;
    }
    .topbar-logo svg { width: 28px; height: 28px; }
    .topbar-title {
      font-size: 16px; font-weight: 600;
      background: linear-gradient(135deg, #58a6ff, #a371f7);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .topbar-subtitle {
      font-size: 12px; color: #6e7681; margin-left: 12px;
      padding-left: 12px; border-left: 1px solid #21262d;
    }
    .topbar-stats {
      margin-left: auto;
      display: flex; gap: 20px;
    }
    .stat-pill {
      display: flex; align-items: center; gap: 6px;
      padding: 4px 12px;
      border-radius: 20px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.06);
      font-size: 12px; font-weight: 500;
    }
    .stat-pill .num {
      font-weight: 700;
      font-size: 14px;
    }

    /* ─── Legend ─── */
    .legend {
      position: fixed; top: 72px; left: 16px;
      background: rgba(13, 19, 33, 0.92);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(88, 166, 255, 0.1);
      border-radius: 12px;
      padding: 16px;
      z-index: 90;
      min-width: 190px;
    }
    .legend h3 {
      font-size: 11px; font-weight: 600;
      text-transform: uppercase; letter-spacing: 1.2px;
      color: #6e7681; margin-bottom: 12px;
    }
    .legend-item {
      display: flex; align-items: center; gap: 10px;
      padding: 5px 0;
      font-size: 13px;
    }
    .legend-dot {
      width: 12px; height: 12px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .legend-section {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid rgba(255,255,255,0.06);
    }
    .legend-edge {
      display: flex; align-items: center; gap: 8px;
      padding: 3px 0; font-size: 12px; color: #8b949e;
    }
    .legend-line {
      width: 24px; height: 2px;
      border-radius: 1px;
    }

    /* ─── Detail Panel ─── */
    .detail-panel {
      position: fixed; top: 72px; right: 16px;
      width: 340px;
      background: rgba(13, 19, 33, 0.95);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(88, 166, 255, 0.1);
      border-radius: 12px;
      padding: 0;
      z-index: 90;
      display: none;
      overflow: hidden;
    }
    .detail-panel.active { display: block; }
    .detail-header {
      padding: 16px 20px;
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .detail-id {
      font-size: 11px; font-weight: 600;
      text-transform: uppercase; letter-spacing: 1px;
      margin-bottom: 6px;
    }
    .detail-title {
      font-size: 14px; font-weight: 500;
      color: #e6edf3; line-height: 1.4;
    }
    .detail-body { padding: 16px 20px; }
    .detail-row {
      display: flex; justify-content: space-between;
      padding: 6px 0;
      font-size: 13px;
      border-bottom: 1px solid rgba(255,255,255,0.03);
    }
    .detail-label { color: #6e7681; }
    .detail-value { font-weight: 500; }
    .detail-tags {
      display: flex; flex-wrap: wrap; gap: 4px;
      margin-top: 12px;
    }
    .tag {
      font-size: 11px; padding: 2px 8px;
      border-radius: 10px;
      background: rgba(88, 166, 255, 0.1);
      border: 1px solid rgba(88, 166, 255, 0.15);
      color: #58a6ff;
    }
    .detail-deps {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid rgba(255,255,255,0.06);
    }
    .detail-deps h4 {
      font-size: 11px; font-weight: 600;
      text-transform: uppercase; letter-spacing: 1px;
      color: #6e7681; margin-bottom: 8px;
    }
    .dep-item {
      font-size: 12px; padding: 4px 0;
      display: flex; gap: 6px; align-items: center;
    }
    .dep-arrow { color: #6e7681; }
    .dep-type {
      font-size: 10px; padding: 1px 6px;
      border-radius: 6px;
      background: rgba(255,255,255,0.05);
      color: #8b949e;
    }
    .close-btn {
      position: absolute; top: 12px; right: 14px;
      background: none; border: none;
      color: #6e7681; font-size: 20px; cursor: pointer;
      transition: color 0.2s;
    }
    .close-btn:hover { color: #e6edf3; }
    .confidence-badge {
      display: inline-block; padding: 2px 8px;
      border-radius: 10px; font-size: 11px; font-weight: 600;
    }
    .confidence-low { background: rgba(248,81,73,0.15); color: #f85149; }
    .confidence-medium { background: rgba(210,153,34,0.15); color: #d29922; }
    .confidence-high { background: rgba(63,185,80,0.15); color: #3fb950; }

    /* ─── SVG ─── */
    svg { width: 100%; height: 100%; }
    .link {
      stroke-opacity: 0.35;
      stroke-width: 1.5;
    }
    .link:hover {
      stroke-opacity: 0.8;
      stroke-width: 2.5;
    }
    .link-label {
      font-size: 9px;
      fill: #484f58;
      pointer-events: none;
    }
    .node-circle {
      stroke-width: 2;
      cursor: pointer;
      transition: r 0.2s;
    }
    .node-circle:hover {
      filter: brightness(1.3) drop-shadow(0 0 8px currentColor);
    }
    .node-label {
      font-family: 'Inter', sans-serif;
      font-size: 10px;
      font-weight: 600;
      fill: #c9d1d9;
      pointer-events: none;
      text-anchor: middle;
    }
    .arrow-head {
      fill-opacity: 0.5;
    }

    /* ─── Controls ─── */
    .controls {
      position: fixed; bottom: 20px; left: 50%;
      transform: translateX(-50%);
      display: flex; gap: 8px;
      background: rgba(13, 19, 33, 0.9);
      border: 1px solid rgba(88, 166, 255, 0.1);
      border-radius: 12px; padding: 8px 16px;
      z-index: 90;
    }
    .ctrl-btn {
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.08);
      color: #c9d1d9; padding: 6px 14px;
      border-radius: 8px; font-size: 12px;
      font-family: 'Inter', sans-serif;
      cursor: pointer; transition: all 0.2s;
    }
    .ctrl-btn:hover {
      background: rgba(88, 166, 255, 0.15);
      border-color: rgba(88, 166, 255, 0.3);
    }
    .ctrl-btn.active {
      background: rgba(88, 166, 255, 0.2);
      border-color: rgba(88, 166, 255, 0.4);
      color: #58a6ff;
    }
  </style>
</head>
<body>

  <!-- Top Bar -->
  <div class="topbar">
    <div class="topbar-logo">
      <svg viewBox="0 0 24 24" fill="none" stroke="url(#grad)" stroke-width="2">
        <defs><linearGradient id="grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#58a6ff"/><stop offset="100%" stop-color="#a371f7"/></linearGradient></defs>
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
      </svg>
      <span class="topbar-title">spec-graph</span>
      <span class="topbar-subtitle">Lectura de Correos — MAPFRE TRAMES</span>
    </div>
    <div class="topbar-stats">
      <div class="stat-pill"><span class="num" style="color:#58a6ff">${totalSpecs}</span> specs</div>
      <div class="stat-pill"><span class="num" style="color:#a371f7">${graph.edges.length}</span> edges</div>
      <div class="stat-pill"><span class="num" style="color:#3fb950">${byStatus['draft'] || 0}</span> draft</div>
    </div>
  </div>

  <!-- Legend -->
  <div class="legend">
    <h3>Layers</h3>
    <div class="legend-item"><div class="legend-dot" style="background:#58a6ff"></div> Architecture</div>
    <div class="legend-item"><div class="legend-dot" style="background:#3fb950"></div> Domain</div>
    <div class="legend-item"><div class="legend-dot" style="background:#f85149"></div> Operations (KE)</div>
    <div class="legend-item"><div class="legend-dot" style="background:#d29922"></div> Operations (RUN)</div>
    <div class="legend-section">
      <h3>Relations</h3>
      <div class="legend-edge"><div class="legend-line" style="background:#f85149"></div> constrained-by</div>
      <div class="legend-edge"><div class="legend-line" style="background:#3fb950"></div> resolves-with</div>
      <div class="legend-edge"><div class="legend-line" style="background:#58a6ff"></div> activates</div>
      <div class="legend-edge"><div class="legend-line" style="background:#a371f7"></div> extends</div>
    </div>
  </div>

  <!-- Detail Panel -->
  <div class="detail-panel" id="detailPanel">
    <button class="close-btn" onclick="closeDetail()">×</button>
    <div class="detail-header">
      <div class="detail-id" id="detailId"></div>
      <div class="detail-title" id="detailTitle"></div>
    </div>
    <div class="detail-body">
      <div class="detail-row"><span class="detail-label">Layer</span><span class="detail-value" id="detailLayer"></span></div>
      <div class="detail-row"><span class="detail-label">Status</span><span class="detail-value" id="detailStatus"></span></div>
      <div class="detail-row"><span class="detail-label">Confidence</span><span id="detailConfidence"></span></div>
      <div class="detail-row"><span class="detail-label">Version</span><span class="detail-value" id="detailVersion"></span></div>
      <div class="detail-row"><span class="detail-label">File</span><span class="detail-value" id="detailFile" style="font-size:11px;color:#58a6ff"></span></div>
      <div class="detail-tags" id="detailTags"></div>
      <div class="detail-deps">
        <h4>Dependencies</h4>
        <div id="detailDeps"></div>
      </div>
    </div>
  </div>

  <!-- Controls -->
  <div class="controls">
    <button class="ctrl-btn" onclick="resetZoom()">⟲ Reset</button>
    <button class="ctrl-btn" id="btnLabels" onclick="toggleLabels()">Labels: ON</button>
    <button class="ctrl-btn" id="btnEdgeLabels" onclick="toggleEdgeLabels()">Edge Labels: ON</button>
  </div>

  <svg id="graph"></svg>

  <script src="https://d3js.org/d3.v7.min.js"></script>
  <script>
    const nodes = ${nodesJSON};
    const edges = ${edgesJSON};

    // ─── Color Schemes ───
    function nodeColor(n) {
      if (n.id.startsWith('ARCH')) return '#58a6ff';
      if (n.id.startsWith('DOM'))  return '#3fb950';
      if (n.id.startsWith('OPS-KE')) return '#f85149';
      if (n.id.startsWith('OPS-RUN')) return '#d29922';
      if (n.id.startsWith('WRK')) return '#a371f7';
      if (n.id.startsWith('ADR')) return '#f0883e';
      if (n.id.startsWith('RULE')) return '#bc8cff';
      return '#8b949e';
    }

    function edgeColor(rel) {
      switch(rel) {
        case 'constrained-by': return '#f85149';
        case 'resolves-with':  return '#3fb950';
        case 'activates':      return '#58a6ff';
        case 'extends':        return '#a371f7';
        case 'mitigated-by':   return '#d29922';
        default:               return '#484f58';
      }
    }

    function nodeRadius(n) {
      if (n.id.startsWith('ARCH') || n.id.startsWith('DOM')) return 22;
      return 16;
    }

    // ─── D3 Setup ───
    const width = window.innerWidth;
    const height = window.innerHeight;

    const svg = d3.select('#graph')
      .attr('viewBox', [0, 0, width, height]);

    // Arrow markers
    const markerTypes = ['constrained-by', 'resolves-with', 'activates', 'extends', 'mitigated-by', 'unknown'];
    markerTypes.forEach(t => {
      svg.append('defs').append('marker')
        .attr('id', 'arrow-' + t)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 28)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', edgeColor(t))
        .attr('class', 'arrow-head');
    });

    const g = svg.append('g');

    // Zoom
    const zoom = d3.zoom()
      .scaleExtent([0.2, 4])
      .on('zoom', (e) => g.attr('transform', e.transform));
    svg.call(zoom);

    // ─── Simulation ───
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(edges).id(d => d.id).distance(150).strength(0.4))
      .force('charge', d3.forceManyBody().strength(-600))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40));

    // ─── Draw Edges ───
    const link = g.append('g')
      .selectAll('line')
      .data(edges)
      .join('line')
      .attr('class', 'link')
      .attr('stroke', d => edgeColor(d.relation))
      .attr('marker-end', d => 'url(#arrow-' + (d.relation || 'unknown') + ')');

    const linkLabel = g.append('g')
      .selectAll('text')
      .data(edges)
      .join('text')
      .attr('class', 'link-label')
      .text(d => d.relation);

    // ─── Draw Nodes ───
    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .call(d3.drag()
        .on('start', dragStarted)
        .on('drag', dragged)
        .on('end', dragEnded));

    // Glow filter
    const defs = svg.append('defs');
    const filter = defs.append('filter').attr('id', 'glow');
    filter.append('feGaussianBlur').attr('stdDeviation', 3).attr('result', 'blur');
    filter.append('feMerge')
      .selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic'])
      .join('feMergeNode')
      .attr('in', d => d);

    node.append('circle')
      .attr('class', 'node-circle')
      .attr('r', d => nodeRadius(d))
      .attr('fill', d => nodeColor(d))
      .attr('stroke', d => d3.color(nodeColor(d)).darker(0.5))
      .style('filter', 'url(#glow)')
      .on('click', (e, d) => showDetail(d));

    // Inner icon text (abbreviation)
    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', d => d.id.startsWith('ARCH') || d.id.startsWith('DOM') ? '8px' : '7px')
      .attr('font-weight', '700')
      .attr('fill', '#0a0e17')
      .attr('pointer-events', 'none')
      .text(d => {
        if (d.id.startsWith('OPS-KE')) return 'KE';
        if (d.id.startsWith('OPS-RUN')) return 'RUN';
        if (d.id.startsWith('ARCH')) return 'ARCH';
        if (d.id.startsWith('DOM')) return 'DOM';
        return d.id.substring(0, 3);
      });

    const labels = node.append('text')
      .attr('class', 'node-label')
      .attr('dy', d => nodeRadius(d) + 14)
      .text(d => d.id);

    // ─── Simulation Tick ───
    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      linkLabel
        .attr('x', d => (d.source.x + d.target.x) / 2)
        .attr('y', d => (d.source.y + d.target.y) / 2);

      node.attr('transform', d => \`translate(\${d.x},\${d.y})\`);
    });

    // ─── Drag ───
    function dragStarted(e, d) {
      if (!e.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x; d.fy = d.y;
    }
    function dragged(e, d) { d.fx = e.x; d.fy = e.y; }
    function dragEnded(e, d) {
      if (!e.active) simulation.alphaTarget(0);
      d.fx = null; d.fy = null;
    }

    // ─── Detail Panel ───
    function showDetail(d) {
      const panel = document.getElementById('detailPanel');
      panel.classList.add('active');
      document.getElementById('detailId').textContent = d.id;
      document.getElementById('detailId').style.color = nodeColor(d);
      document.getElementById('detailTitle').textContent = d.title;
      document.getElementById('detailLayer').textContent = d.layer;
      document.getElementById('detailStatus').textContent = d.status;
      document.getElementById('detailVersion').textContent = d.version;
      document.getElementById('detailFile').textContent = d.filePath;

      const confEl = document.getElementById('detailConfidence');
      confEl.textContent = d.confidence;
      confEl.className = 'confidence-badge confidence-' + d.confidence;

      const tagsEl = document.getElementById('detailTags');
      tagsEl.innerHTML = (d.tags || []).map(t => '<span class="tag">' + t + '</span>').join('');

      // Find edges for this node
      const depsEl = document.getElementById('detailDeps');
      const related = edges.filter(e =>
        (e.source.id || e.source) === d.id || (e.target.id || e.target) === d.id
      );
      if (related.length === 0) {
        depsEl.innerHTML = '<div style="font-size:12px;color:#6e7681">No connections</div>';
      } else {
        depsEl.innerHTML = related.map(e => {
          const srcId = e.source.id || e.source;
          const tgtId = e.target.id || e.target;
          const isSource = srcId === d.id;
          const otherId = isSource ? tgtId : srcId;
          const direction = isSource ? '→' : '←';
          return '<div class="dep-item">' +
            '<span class="dep-arrow">' + direction + '</span>' +
            '<span style="color:' + nodeColor({id: otherId}) + '">' + otherId + '</span>' +
            '<span class="dep-type">' + e.relation + '</span>' +
          '</div>';
        }).join('');
      }
    }

    function closeDetail() {
      document.getElementById('detailPanel').classList.remove('active');
    }

    // ─── Controls ───
    let showLabels = true;
    let showEdgeLabels = true;

    function toggleLabels() {
      showLabels = !showLabels;
      labels.style('display', showLabels ? 'block' : 'none');
      document.getElementById('btnLabels').textContent = 'Labels: ' + (showLabels ? 'ON' : 'OFF');
      document.getElementById('btnLabels').classList.toggle('active', !showLabels);
    }

    function toggleEdgeLabels() {
      showEdgeLabels = !showEdgeLabels;
      linkLabel.style('display', showEdgeLabels ? 'block' : 'none');
      document.getElementById('btnEdgeLabels').textContent = 'Edge Labels: ' + (showEdgeLabels ? 'ON' : 'OFF');
      document.getElementById('btnEdgeLabels').classList.toggle('active', !showEdgeLabels);
    }

    function resetZoom() {
      svg.transition().duration(750).call(zoom.transform, d3.zoomIdentity);
    }
  </script>
</body>
</html>`;
}
