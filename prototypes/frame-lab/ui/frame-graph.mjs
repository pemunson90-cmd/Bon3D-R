// Canvas2D instrumentation only. No renderer, clock, input or device policy ownership.
const DEFAULT_SERIES = Object.freeze([
  Object.freeze({ key: 'intervalMs', label: 'Render interval', color: '#80afed' }),
  Object.freeze({ key: 'cpuMs', label: 'CPU submit', color: '#e8ab71' }),
]);
const finite = value => typeof value === 'number' && Number.isFinite(value);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const timestamp = sample => sample?.nowMs ?? sample?.timestampMs ?? sample?.timeMs;
const valueFor = (sample, key) => key === 'intervalMs' ? (sample.intervalMs ?? sample.renderIntervalMs ?? sample.frameMs) : sample[key];
const decimal = value => Math.abs(value - Math.round(value)) < 0.01 ? String(Math.round(value)) : value.toFixed(1);

function labelWidth(ctx, value) { return ctx.measureText ? ctx.measureText(value).width : value.length * 6; }
function shorten(ctx, value, width) {
  if (labelWidth(ctx, value) <= width) return value;
  let text = value;
  while (text.length && labelWidth(ctx, `${text}...`) > width) text = text.slice(0, -1);
  return `${text}...`;
}

// Preserve local extrema when reducing dense traces, including isolated spikes.
function reducePoints(points, limit) {
  if (points.length <= limit) return points;
  const stride = Math.ceil(points.length / Math.max(1, Math.floor(limit / 4)));
  const reduced = [];
  for (let start = 0; start < points.length; start += stride) {
    const group = points.slice(start, start + stride);
    const valid = group.filter(point => finite(point.y));
    const indices = new Set([0, group.length - 1]);
    if (valid.length) {
      const low = valid.reduce((a, b) => a.y <= b.y ? a : b), high = valid.reduce((a, b) => a.y >= b.y ? a : b);
      indices.add(group.indexOf(low)); indices.add(group.indexOf(high));
    }
    for (const index of [...indices].sort((a, b) => a - b)) reduced.push(group[index]);
  }
  return reduced;
}

/**
 * Draw live or recorded timing without owning an animation loop.
 * Samples: {nowMs, intervalMs?, cpuMs?, callbackMs?}; timestampMs/timeMs accepted.
 * Series: {key,label,color}, or {label,color,points:[{x,y}]} for an explicit trace.
 * windowMs is the trailing window; endMs can move that window during scrubbing.
 * cursorMs chooses the nearest in-window sample. Values remain unclipped in output.
 * rangeMs controls vertical display only. Large spikes get top-edge triangles.
 */
export function drawFrameGraph(canvas, {
  samples = [], series = DEFAULT_SERIES, targetMs = 1000 / 60,
  windowMs = 10000, rangeMs = 60, cursorMs = null, title = 'Frame timing',
  pixelRatio, endMs, maxSamples = 4096, maxPoints = 640, spikeMs,
} = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('A Canvas2D-compatible canvas is required.');
  const bounds = canvas.getBoundingClientRect?.();
  const width = Math.max(1, Number(canvas.clientWidth || bounds?.width || 640));
  const height = Math.max(100, Number(canvas.clientHeight || bounds?.height || 180));
  const ratio = clamp(finite(pixelRatio) ? pixelRatio : (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1), 1, 3);
  const backingWidth = Math.round(width * ratio), backingHeight = Math.round(height * ratio);
  if (canvas.width !== backingWidth || canvas.height !== backingHeight) { canvas.width = backingWidth; canvas.height = backingHeight; }
  const ctx = canvas.getContext('2d');
  if (!ctx) return { available: false, reason: 'Canvas2D unavailable', width, height, pixelRatio: ratio };
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height);
  ctx.font = '10px ui-monospace, monospace'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const limit = clamp(Math.floor(Number(maxSamples) || 4096), 16, 16384);
  const input = Array.isArray(samples) ? samples : [];
  const records = input.slice(-limit).map((sample, index) => ({ sample, index: Math.max(0, input.length - limit) + index, nowMs: timestamp(sample) }))
    .filter(record => finite(record.nowMs)).sort((a, b) => a.nowMs - b.nowMs);
  const definitions = (Array.isArray(series) && series.length ? series : DEFAULT_SERIES).slice(0, 6);
  const lines = definitions.map((definition, index) => ({
    key: definition.key ?? `series${index}`, label: String(definition.label || definition.key || `Series ${index + 1}`), color: definition.color || '#8bd4b0',
    points: Array.isArray(definition.points)
      ? definition.points.slice(-limit).map(point => ({ x: point.x ?? timestamp(point), y: finite(point.y) && point.y >= 0 ? point.y : null })).filter(point => finite(point.x)).sort((a, b) => a.x - b.x)
      : records.map(record => { const value = valueFor(record.sample, definition.key); return { x: record.nowMs, y: finite(value) && value >= 0 ? value : null, record }; }),
  }));
  const timestamps = lines.flatMap(line => line.points.map(point => point.x));
  const latest = timestamps.length ? Math.max(...timestamps) : 0;
  const earliest = timestamps.length ? Math.min(...timestamps) : 0;
  const windowLength = finite(windowMs) && windowMs > 0 ? Math.min(windowMs, 3600000) : 10000;
  const end = finite(endMs) ? endMs : latest;
  const start = timestamps.length ? Math.max(earliest, end - windowLength) : end - windowLength;
  const domainEnd = end > start ? end : start + Math.min(windowLength, 1000);
  const maxY = finite(rangeMs) && rangeMs > 0 ? clamp(rangeMs, 1, 10000) : 60;
  const shownRecords = records.filter(record => record.nowMs >= start && record.nowMs <= domainEnd);
  for (const line of lines) line.points = line.points.filter(point => point.x >= start && point.x <= domainEnd);

  const left = width < 400 ? 37 : 45, right = 14, bottom = 25;
  ctx.fillStyle = '#cbdadf'; ctx.fillText(shorten(ctx, String(title), Math.max(0, width - left - right)), left, 13);
  let legendX = left, legendY = 28;
  for (const line of lines) {
    const label = shorten(ctx, line.label, Math.max(25, width - left - right - 16));
    const length = labelWidth(ctx, label) + 24;
    if (legendX > left && legendX + length > width - right) { legendX = left; legendY += 13; }
    ctx.fillStyle = line.color; ctx.fillRect(legendX, legendY - 7, 9, 2); ctx.fillText(label, legendX + 13, legendY - 3); legendX += length;
  }
  const top = legendY + 8;
  const plot = { x: left, y: top, width: Math.max(1, width - left - right), height: Math.max(20, height - top - bottom) };
  const xAt = x => plot.x + (x - start) / (domainEnd - start) * plot.width;
  const yAt = y => plot.y + (1 - clamp(y, 0, maxY) / maxY) * plot.height;
  ctx.fillStyle = '#9badb2'; ctx.fillText('ms', 7, top - 4);
  const references = [];
  for (let tick = 0; tick <= 3; tick++) {
    const value = maxY * tick / 3, y = yAt(value);
    ctx.strokeStyle = '#304148'; ctx.lineWidth = 1; ctx.setLineDash?.([]); ctx.beginPath(); ctx.moveTo(plot.x, y); ctx.lineTo(plot.x + plot.width, y); ctx.stroke();
    ctx.fillStyle = '#9badb2'; ctx.fillText(decimal(value), 7, y + 3);
  }
  const budgets = [1000 / 60, 1000 / 30];
  if (finite(targetMs) && targetMs > 0 && !budgets.some(value => Math.abs(value - targetMs) < 0.05)) budgets.push(targetMs);
  for (const value of budgets.sort((a, b) => a - b)) {
    if (value > maxY) continue;
    const y = yAt(value), isTarget = finite(targetMs) && Math.abs(value - targetMs) < 0.05;
    ctx.strokeStyle = isTarget ? '#b0c5ab' : '#61757e'; ctx.lineWidth = 1; ctx.setLineDash?.([3, 4]);
    ctx.beginPath(); ctx.moveTo(plot.x, y); ctx.lineTo(plot.x + plot.width, y); ctx.stroke();
    const label = `${decimal(value)}${isTarget ? ' budget' : ''}`;
    ctx.fillStyle = '#b7c6ca'; ctx.fillText(label, Math.max(plot.x + 3, plot.x + plot.width - labelWidth(ctx, label) - 3), Math.max(plot.y + 9, y - 3));
    references.push({ valueMs: value, y, target: isTarget });
  }
  ctx.setLineDash?.([]);
  const xTicks = width < 400 ? 2 : 4;
  for (let index = 0; index <= xTicks; index++) {
    const x = plot.x + plot.width * index / xTicks, offset = (domainEnd - start) * (index / xTicks - 1) / 1000;
    const label = `${offset === 0 ? '0' : decimal(offset)}s`;
    ctx.fillStyle = '#9badb2'; ctx.fillText(label, clamp(x - labelWidth(ctx, label) / 2, plot.x, width - right - labelWidth(ctx, label)), plot.y + plot.height + 16);
  }

  const threshold = finite(spikeMs) && spikeMs >= 0 ? spikeMs : Math.max(1000 / 30, (finite(targetMs) ? targetMs : 1000 / 60) * 1.5);
  const pointLimit = clamp(Math.floor(Number(maxPoints) || 640), 16, 2048);
  const spikes = [], clippedSpikes = [];
  let drawnPoints = 0;
  for (const line of lines) {
    const points = reducePoints(line.points, pointLimit);
    ctx.strokeStyle = line.color; ctx.fillStyle = line.color; ctx.lineWidth = 1.5; ctx.beginPath();
    let connected = false;
    for (const point of points) {
      if (point.y === null) { connected = false; continue; }
      const x = xAt(point.x), y = yAt(point.y);
      if (connected) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      connected = true; drawnPoints++;
    }
    ctx.stroke();
    for (const point of line.points) {
      if (point.y === null || point.y <= threshold) continue;
      const marker = { key: line.key, label: line.label, nowMs: point.x, valueMs: point.y, x: xAt(point.x), y: yAt(point.y), clipped: point.y > maxY };
      spikes.push(marker);
      if (marker.clipped) {
        clippedSpikes.push(marker); ctx.beginPath(); ctx.moveTo(marker.x, plot.y); ctx.lineTo(marker.x - 3, plot.y + 5); ctx.lineTo(marker.x + 3, plot.y + 5); ctx.closePath(); ctx.fill();
      } else { ctx.fillRect(marker.x - 1.5, marker.y - 1.5, 3, 3); }
    }
  }
  if (clippedSpikes.length) {
    ctx.fillStyle = '#f1c68b'; const label = `${clippedSpikes.length} clipped spike${clippedSpikes.length === 1 ? '' : 's'}`;
    ctx.fillText(label, Math.max(plot.x + 3, plot.x + plot.width - labelWidth(ctx, label) - 3), plot.y + 11);
  }
  if (!lines.some(line => line.points.some(point => point.y !== null))) {
    ctx.fillStyle = '#9badb2'; ctx.fillText('Waiting for timing samples', plot.x + 8, plot.y + plot.height / 2);
  }

  let cursor = null;
  if (finite(cursorMs) && timestamps.length) {
    const candidates = shownRecords.length ? shownRecords.map(record => ({ nowMs: record.nowMs, index: record.index, sample: record.sample }))
      : [...new Set(lines.flatMap(line => line.points.map(point => point.x)))].map((nowMs, index) => ({ nowMs, index, sample: null }));
    if (candidates.length) {
      const nearest = candidates.reduce((a, b) => Math.abs(a.nowMs - cursorMs) <= Math.abs(b.nowMs - cursorMs) ? a : b);
      const values = lines.map(line => {
        const point = line.points.find(point => point.x === nearest.nowMs);
        return { key: line.key, label: line.label, color: line.color, valueMs: point?.y ?? null };
      });
      const x = xAt(nearest.nowMs);
      cursor = { nowMs: nearest.nowMs, index: nearest.index, sample: nearest.sample, x, values };
      ctx.strokeStyle = '#e8f0ec'; ctx.lineWidth = 1; ctx.setLineDash?.([2, 3]); ctx.beginPath(); ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.height); ctx.stroke(); ctx.setLineDash?.([]);
      const labels = [`t ${(nearest.nowMs / 1000).toFixed(2)}s`, ...values.map(value => `${value.label}: ${value.valueMs === null ? '--' : decimal(value.valueMs)} ms`)];
      const boxWidth = Math.min(plot.width - 4, Math.max(...labels.map(label => labelWidth(ctx, label))) + 12);
      const boxHeight = labels.length * 12 + 6, boxX = clamp(x + 8, plot.x + 2, plot.x + plot.width - boxWidth - 2), boxY = plot.y + Math.max(2, plot.height - boxHeight - 3);
      ctx.fillStyle = '#0e181ff2'; ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
      labels.forEach((label, index) => { ctx.fillStyle = index === 0 ? '#e3ebe8' : values[index - 1].color; ctx.fillText(shorten(ctx, label, boxWidth - 10), boxX + 5, boxY + 12 * (index + 1)); });
    }
  }
  return {
    available: true, width, height, pixelRatio: ratio, plot,
    domain: { startMs: start, endMs: domainEnd, maxMs: maxY },
    sampleCount: shownRecords.length, sourceCount: input.length, inspectedSamples: records.length,
    truncatedSamples: Math.max(0, input.length - limit), drawnPoints,
    series: lines.map(line => ({ key: line.key, label: line.label, color: line.color, sampleCount: line.points.length })),
    references, spikeThresholdMs: threshold, spikes, clippedSpikes, cursor,
  };
}
