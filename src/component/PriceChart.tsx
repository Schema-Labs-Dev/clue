'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';

interface PriceDataPoint {
  date: string;
  price: number;
}

type TimeRange = '1W' | '1M' | '3M' | '6M' | 'ALL';

interface PriceChartProps {
  data: PriceDataPoint[];
  width?: number;
  height?: number;
  color?: string;
}

function filterDataByRange(data: PriceDataPoint[], range: TimeRange): PriceDataPoint[] {
  if (range === 'ALL') return data;
  const now = new Date();
  const cutoff = new Date();
  switch (range) {
    case '1W': cutoff.setDate(now.getDate() - 7); break;
    case '1M': cutoff.setMonth(now.getMonth() - 1); break;
    case '3M': cutoff.setMonth(now.getMonth() - 3); break;
    case '6M': cutoff.setMonth(now.getMonth() - 6); break;
  }
  const filtered = data.filter(d => new Date(d.date) >= cutoff);
  return filtered.length > 1 ? filtered : data;
}

function bezierPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
  }
  return d;
}

export default function PriceChart({
  data,
  width = 700,
  height = 340,
  color = '#6E98FB',
}: PriceChartProps) {
  const [range, setRange] = useState<TimeRange>('ALL');
  const [hover, setHover] = useState<{ x: number; y: number; dataIndex: number } | null>(null);
  const [mounted, setMounted] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const padding = { top: 20, right: 20, bottom: 40, left: 60 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const filtered = useMemo(() => filterDataByRange(data, range), [data, range]);

  const { minPrice, maxPrice, points } = useMemo(() => {
    if (filtered.length === 0) return { minPrice: 0, maxPrice: 0, points: [] };
    const prices = filtered.map(d => d.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const spread = max - min || 1;
    const pts = filtered.map((d, i) => ({
      x: padding.left + (i / Math.max(filtered.length - 1, 1)) * chartW,
      y: padding.top + chartH - ((d.price - min) / spread) * chartH,
    }));
    return { minPrice: min, maxPrice: max, points: pts };
  }, [filtered, chartW, chartH, padding.left, padding.top]);

  const linePath = useMemo(() => bezierPath(points), [points]);
  const areaPath = useMemo(() => {
    if (!linePath) return '';
    return `${linePath} L ${points[points.length - 1].x},${padding.top + chartH} L ${points[0].x},${padding.top + chartH} Z`;
  }, [linePath, points, padding.top, chartH]);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const pathLength = 2000;

  const gridLines = useMemo(() => {
    const lines: { y: number; label: string }[] = [];
    const spread = maxPrice - minPrice || 1;
    for (let i = 0; i <= 4; i++) {
      const price = minPrice + (spread * i) / 4;
      const y = padding.top + chartH - (i / 4) * chartH;
      lines.push({ y, label: `$${price.toFixed(2)}` });
    }
    return lines;
  }, [minPrice, maxPrice, chartH, padding.top]);

  const xLabels = useMemo(() => {
    if (filtered.length === 0) return [];
    const count = Math.min(6, filtered.length);
    const labels: { x: number; label: string }[] = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.round((i / (count - 1)) * (filtered.length - 1));
      const d = new Date(filtered[idx].date);
      labels.push({
        x: padding.left + (idx / Math.max(filtered.length - 1, 1)) * chartW,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
    }
    return labels;
  }, [filtered, chartW, padding.left]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (!svgRef.current || points.length === 0) return;
      const rect = svgRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      let closest = 0;
      let minDist = Infinity;
      for (let i = 0; i < points.length; i++) {
        const dist = Math.abs(points[i].x - mx);
        if (dist < minDist) { minDist = dist; closest = i; }
      }
      setHover({ x: points[closest].x, y: points[closest].y, dataIndex: closest });
    },
    [points],
  );

  const ranges: TimeRange[] = ['1W', '1M', '3M', '6M', 'ALL'];

  return (
    <div className="font-[family-name:var(--font-google-sans)]">
      <div className="flex items-center gap-2 mb-3">
        {ranges.map(r => (
          <button
            key={r}
            onClick={() => { setRange(r); setMounted(false); setTimeout(() => setMounted(true), 50); }}
            className={`px-3 py-1 rounded-[10px] text-xs font-medium transition-colors duration-200 ${
              range === r
                ? 'bg-black text-white'
                : 'bg-black/5 text-black hover:bg-black/10'
            }`}
          >
            {r}
          </button>
        ))}
      </div>
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.25} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {gridLines.map((g, i) => (
          <g key={i}>
            <line
              x1={padding.left}
              y1={g.y}
              x2={padding.left + chartW}
              y2={g.y}
              stroke="#e5e7eb"
              strokeWidth={1}
            />
            <text
              x={padding.left - 8}
              y={g.y + 4}
              textAnchor="end"
              className="fill-gray-400 text-[10px] font-[family-name:var(--font-google-sans)]"
            >
              {g.label}
            </text>
          </g>
        ))}

        {/* X labels */}
        {xLabels.map((l, i) => (
          <text
            key={i}
            x={l.x}
            y={height - 8}
            textAnchor="middle"
            className="fill-gray-400 text-[10px] font-[family-name:var(--font-google-sans)]"
          >
            {l.label}
          </text>
        ))}

        {/* Area fill */}
        {areaPath && (
          <path d={areaPath} fill="url(#chartGradient)" opacity={mounted ? 1 : 0} style={{ transition: 'opacity 0.6s ease' }} />
        )}

        {/* Line */}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray={pathLength}
            strokeDashoffset={mounted ? 0 : pathLength}
            style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
          />
        )}

        {/* Hover crosshair */}
        {hover && filtered[hover.dataIndex] && (
          <>
            <line
              x1={hover.x}
              y1={padding.top}
              x2={hover.x}
              y2={padding.top + chartH}
              stroke="#000"
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.4}
            />
            <line
              x1={padding.left}
              y1={hover.y}
              x2={padding.left + chartW}
              y2={hover.y}
              stroke="#000"
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.4}
            />
            <circle cx={hover.x} cy={hover.y} r={5} fill={color} stroke="white" strokeWidth={2} />
            <rect
              x={hover.x - 60}
              y={hover.y - 44}
              width={120}
              height={34}
              rx={8}
              fill="#000"
            />
            <text
              x={hover.x}
              y={hover.y - 30}
              textAnchor="middle"
              className="fill-white text-[10px] font-[family-name:var(--font-google-sans)] font-medium"
            >
              ${filtered[hover.dataIndex].price.toFixed(2)}
            </text>
            <text
              x={hover.x}
              y={hover.y - 18}
              textAnchor="middle"
              className="fill-white/70 text-[9px] font-[family-name:var(--font-google-sans)]"
            >
              {filtered[hover.dataIndex].date}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}
