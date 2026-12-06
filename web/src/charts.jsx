import { useMemo, useState } from 'react'

const lin = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)
const f2 = (v) => v.toFixed(2)
const f3 = (v) => v.toFixed(3)
const pct = (v, total) => `${(v / total) * 100}%`

export const SOI_COLORS = { low: 'var(--soi-low)', avg: 'var(--soi-avg)', high: 'var(--soi-high)' }
export const SOI_LABELS = { low: 'Low SOI (−1 SD)', avg: 'Average SOI', high: 'High SOI (+1 SD)' }

function Tip({ x, y, W, H, children }) {
  return (
    <div className="tip" style={{ left: pct(x, W), top: pct(y, H) }}>
      {children}
    </div>
  )
}

/* ---------------------------------------------------------------- distribution */
export function DistributionChart({ dist, n }) {
  const W = 320, H = 240, m = { t: 18, r: 4, b: 44, l: 34 }
  const [hover, setHover] = useState(null)
  const maxN = 90
  const x = (i) => m.l + ((W - m.l - m.r) / dist.length) * i
  const bw = (W - m.l - m.r) / dist.length
  const y = lin(0, maxN, H - m.b, m.t)
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart of the number of derogation behaviours men reported">
        <g className="grid">
          {[0, 30, 60, 90].map((t) => <line key={t} x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} />)}
        </g>
        <g className="axis">
          {[0, 30, 60, 90].map((t) => <text key={t} x={m.l - 8} y={y(t) + 4} textAnchor="end">{t}</text>)}
          {dist.map((d, i) => <text key={d.d} x={x(i) + bw / 2} y={H - m.b + 18} textAnchor="middle">{d.d}</text>)}
        </g>
        <text className="axis-title" x={(W + m.l) / 2} y={H - 6} textAnchor="middle">Derogation behaviours toward women (0–4)</text>
        {dist.map((d, i) => {
          const top = y(d.n), bx = x(i) + 6, w = bw - 12, r = 4
          return (
            <g key={d.d} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x(i)} y={m.t} width={bw} height={H - m.b - m.t} fill="transparent" />
              <path
                d={`M${bx},${H - m.b} V${top + r} Q${bx},${top} ${bx + r},${top} H${bx + w - r} Q${bx + w},${top} ${bx + w},${top + r} V${H - m.b} Z`}
                fill={d.d === 0 ? 'var(--null)' : 'var(--accent)'}
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              <text x={bx + w / 2} y={top - 6} textAnchor="middle" fontSize="12" fill="var(--ink-2)">{d.n}</text>
            </g>
          )
        })}
        <line className="baseline" x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} />
      </svg>
      {hover !== null && (
        <Tip x={x(hover) + bw / 2} y={y(dist[hover].n)} W={W} H={H}>
          <b>{dist[hover].d} behaviour{dist[hover].d === 1 ? '' : 's'}</b><br />
          {dist[hover].n} men · {((dist[hover].n / n) * 100).toFixed(1)}%
        </Tip>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- scatter-ish: H vs D */
export function ScatterChart({ points }) {
  const W = 320, H = 240, m = { t: 12, r: 10, b: 44, l: 30 }
  const x = lin(1, 6, m.l, W - m.r)
  const y = lin(-0.35, 4.2, H - m.b, m.t)
  // deterministic jitter so the chart doesn't change between renders
  const pts = useMemo(() => points.map((p, i) => {
    const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12345.678
    return { ...p, jx: (a - Math.floor(a) - 0.5) * 0.1, jy: (b - Math.floor(b) - 0.5) * 0.28 }
  }), [points])
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Scatter plot of hostile sexism against derogation for each man">
        <g className="grid">{[0, 1, 2, 3, 4].map((t) => <line key={t} x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} />)}</g>
        <g className="axis">
          {[0, 1, 2, 3, 4].map((t) => <text key={t} x={m.l - 8} y={y(t) + 4} textAnchor="end">{t}</text>)}
          {[1, 2, 3, 4, 5, 6].map((t) => <text key={t} x={x(t)} y={H - m.b + 18} textAnchor="middle">{t}</text>)}
        </g>
        <text className="axis-title" x={(W + m.l) / 2} y={H - 6} textAnchor="middle">Hostile sexism (1–6)</text>
        {pts.map((p, i) => (
          <circle key={i} cx={x(p.h + p.jx)} cy={y(p.d + p.jy)} r="4" fill="var(--accent)" fillOpacity="0.45" stroke="var(--surface)" strokeWidth="1" />
        ))}
      </svg>
    </div>
  )
}

/* ---------------------------------------------------------------- predicted lines */
export function PredictionChart({ lines, points }) {
  const W = 680, H = 380, m = { t: 16, r: 12, b: 52, l: 52 }
  const x = lin(1, 6, m.l, W - m.r)
  const y = lin(-0.2, 4.2, H - m.b, m.t)
  const [hi, setHi] = useState(null)
  const keys = ['low', 'avg', 'high']
  const grid = lines.avg.map((p) => p.h)
  const pts = useMemo(() => points.map((p, i) => {
    const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12345.678
    return { ...p, jx: (a - Math.floor(a) - 0.5) * 0.08, jy: (b - Math.floor(b) - 0.5) * 0.2 }
  }), [points])

  const path = (arr, key = 'y') => arr.map((p, i) => `${i ? 'L' : 'M'}${x(p.h).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')
  const band = (arr) => `${path(arr, 'hi')} ${[...arr].reverse().map((p) => `L${x(p.h).toFixed(1)},${y(p.lo).toFixed(1)}`).join(' ')} Z`

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const sx = ((e.clientX - r.left) / r.width) * W
    if (sx < m.l || sx > W - m.r) return setHi(null)
    const hv = 1 + ((sx - m.l) / (W - m.l - m.r)) * 5
    let best = 0
    grid.forEach((g, i) => { if (Math.abs(g - hv) < Math.abs(grid[best] - hv)) best = i })
    setHi(best)
  }

  return (
    <div className="chart">
      <div className="legend">
        {keys.map((k) => <span key={k}><i style={{ background: SOI_COLORS[k] }} />{SOI_LABELS[k]}</span>)}
        <span><i className="dot" style={{ background: 'var(--points)' }} />Each man (jittered)</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} onMouseMove={onMove} onMouseLeave={() => setHi(null)}
        role="img" aria-label="Predicted derogation rises with hostile sexism at all three levels of sociosexuality">
        <g className="grid">{[0, 1, 2, 3, 4].map((t) => <line key={t} x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} />)}</g>
        <g className="axis">
          {[0, 1, 2, 3, 4].map((t) => <text key={t} x={m.l - 10} y={y(t) + 4} textAnchor="end">{t}</text>)}
          {[1, 2, 3, 4, 5, 6].map((t) => <text key={t} x={x(t)} y={H - m.b + 20} textAnchor="middle">{t}</text>)}
        </g>
        <text className="axis-title" x={(W + m.l) / 2} y={H - 8} textAnchor="middle">Hostile sexism toward women (item mean, 1–6)</text>
        <text className="axis-title" transform={`translate(14 ${(H - m.b + m.t) / 2}) rotate(-90)`} textAnchor="middle">Derogation behaviours (0–4)</text>
        {pts.map((p, i) => (
          <circle key={i} cx={x(p.h + p.jx)} cy={y(p.d + p.jy)} r="3.2" fill="var(--points)" fillOpacity="0.4" />
        ))}
        {keys.map((k) => <path key={k} d={band(lines[k])} fill={SOI_COLORS[k]} fillOpacity="0.1" />)}
        {keys.map((k) => (
          <path key={k} d={path(lines[k])} fill="none" stroke={SOI_COLORS[k]} strokeWidth="2.25"
            strokeLinecap="round" />
        ))}
        {hi !== null && (
          <g>
            <line x1={x(grid[hi])} x2={x(grid[hi])} y1={m.t} y2={H - m.b} stroke="var(--ink-2)" strokeDasharray="3 3" strokeWidth="1" />
            {keys.map((k) => (
              <circle key={k} cx={x(grid[hi])} cy={y(lines[k][hi].y)} r="5" fill={SOI_COLORS[k]} stroke="var(--surface)" strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>
      {hi !== null && (
        <Tip x={x(grid[hi])} y={y(Math.max(...keys.map((k) => lines[k][hi].hi)))} W={W} H={H}>
          <b>Hostile sexism = {grid[hi].toFixed(1)}</b>
          {keys.map((k) => (
            <div className="row" key={k}>
              <span className="sw" style={{ background: SOI_COLORS[k] }} />
              {SOI_LABELS[k]}: {f2(lines[k][hi].y)} <span style={{ opacity: 0.7 }}>[{f2(lines[k][hi].lo)}, {f2(lines[k][hi].hi)}]</span>
            </div>
          ))}
        </Tip>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- dot & whisker */
export function ForestChart({ rows, domain, ref0 = 0, log = false, xLabel, ticks, fmt = f3 }) {
  const W = 680, rowH = 44, m = { t: 8, r: 20, b: 48, l: 200 }
  const H = m.t + rows.length * rowH + m.b
  const tr = log ? Math.log : (v) => v
  const x = (v) => lin(tr(domain[0]), tr(domain[1]), m.l, W - m.r)(tr(v))
  const [hover, setHover] = useState(null)
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={xLabel}>
        <g className="grid">{ticks.map((t) => <line key={t} x1={x(t)} x2={x(t)} y1={m.t} y2={H - m.b} />)}</g>
        <line x1={x(ref0)} x2={x(ref0)} y1={m.t} y2={H - m.b} stroke="var(--ink-2)" strokeWidth="1" strokeDasharray="4 3" />
        <g className="axis">
          {ticks.map((t) => <text key={t} x={x(t)} y={H - m.b + 18} textAnchor="middle">{t}</text>)}
        </g>
        <text className="axis-title" x={(W + m.l) / 2} y={H - 8} textAnchor="middle">{xLabel}</text>
        {rows.map((r, i) => {
          const cy = m.t + i * rowH + rowH / 2
          const sig = r.p < 0.05
          return (
            <g key={r.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={0} y={cy - rowH / 2} width={W} height={rowH} fill={hover === i ? '#f4f3ef' : 'transparent'} />
              <text x={0} y={cy + 4} fontSize="14" fill="var(--ink)">{r.label}</text>
              <line x1={x(r.lo)} x2={x(r.hi)} y1={cy} y2={cy} stroke={r.color || (sig ? 'var(--accent)' : 'var(--null)')} strokeWidth="2.5" strokeLinecap="round" />
              <circle cx={x(r.est)} cy={cy} r="6.5" fill={r.color || (sig ? 'var(--accent)' : 'var(--null)')} stroke="var(--surface)" strokeWidth="2" />
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <Tip x={x(rows[hover].est)} y={m.t + hover * rowH + rowH / 2 - 6} W={W} H={H}>
          <b>{rows[hover].label}</b><br />
          {fmt(rows[hover].est)} · 95% CI [{fmt(rows[hover].lo)}, {fmt(rows[hover].hi)}]<br />
          p {rows[hover].p < 0.001 ? '< .001' : `= ${rows[hover].p.toFixed(3).replace(/^0/, '')}`}
        </Tip>
      )}
    </div>
  )
}
