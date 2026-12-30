import { ChartNoAxesCombined } from 'lucide-react'

function scale(values) {
  if (!values.length) return { min: 0, step: 1 }
  const low = Math.min(...values)
  const high = Math.max(...values)
  const step = [10, 20, 25, 30, 40, 50, 75, 100, 150, 200].find(size =>
    Math.ceil((high + 1) / size) - Math.floor((low - 1) / size) <= 4)
  const lower = Math.floor((low - 1) / step)
  const upper = Math.ceil((high + 1) / step)
  const min = Math.max(0, lower - Math.floor((4 - upper + lower) / 2)) * step
  return { min, step }
}

// Start a new line after each missing reading so gaps stay visible.
function pathsFor(points, daily) {
  const paths = []
  let previous
  for (const point of points) {
    if (point.value == null) {
      previous = null
      continue
    }
    const { x, y } = point
    if (!previous) {
      paths.push({ start: x, line: `M ${x} ${y}` })
    } else {
      const dx = (x - previous.x) / 3
      paths.at(-1).line += daily
        ? ` C ${previous.x + dx} ${previous.y} ${x - dx} ${y} ${x} ${y}`
        : ` L ${x} ${y}`
    }
    paths.at(-1).end = x
    previous = point
  }
  return paths
}

export default function GlucoseChart({ points, daily, onOpenDay }) {
  const values = points.filter(point => point.value != null).map(point => Number(point.value))
  const { min, step } = scale(values)
  const plot = points.map((point, i) => ({
    ...point,
    x: points.length === 1 ? 50 : 100 * i / (points.length - 1),
    y: 100 - (point.value - min) / (step * 4) * 100,
  }))
  const interval = Math.ceil(points.length / 6)
  const last = points.length - 1

  return (
    <section className={`panel trend ${daily ? 'day-trend' : 'month-trend'}`}>
      <div className="panel-heading">
        <h2>{daily ? 'Glucose trend' : 'Daily averages'}</h2>
        <span className="plot-legend">Glucose (mg/dL)</span>
      </div>
      {!values.length ? (
        <div className="empty-plot">
          <ChartNoAxesCombined size={36} />
          <strong>{daily ? 'No readings for this day' : 'No readings for this period'}</strong>
          <p>{daily ? 'Add a reading to start your chart.' : 'Choose a different date to see your trend.'}</p>
        </div>
      ) : (
        <div className="plot">
          {[0, 1, 2, 3, 4].map(tick => (
            <div className="grid-line" key={tick} style={{ bottom: `${25 * tick}%` }}>
              <span>{min + step * tick}</span>
            </div>
          ))}
          <svg className="plot-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#19bc93" stopOpacity=".24" />
                <stop offset="100%" stopColor="#19bc93" stopOpacity=".015" />
              </linearGradient>
            </defs>
            {pathsFor(plot, daily).map(({ line, start, end }) => (
              <g key={start}>
                <path d={`${line} L ${end} 100 L ${start} 100 Z`} fill="url(#area)" />
                <path d={line} stroke="currentColor" fill="none" vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
          {plot.map(({ x, y, label, description, value, date }, i) => (
            <div key={label} className="plot-column" style={{ left: `${x}%` }}>
              {value != null && (daily ? (
                <span className="plot-point" style={{ top: `${y}%` }} role="img" aria-label={`${label}, ${value} mg/dL`}>
                  <span className="point-label">{value}</span>
                </span>
              ) : (
                <button className={`plot-point${values.length === 1 ? ' single-point' : ''}`}
                  style={{ top: `${y}%` }} onClick={() => onOpenDay(date)}
                  aria-label={`View readings for ${description}, average ${value} mg/dL`}>
                  <span className={`point-label ${x < 20 ? 'near-left' : x > 80 ? 'near-right' : ''}`}>
                    {description} · {value} mg/dL
                  </span>
                </button>
              ))}
              {(i === last || (i % interval === 0 && last - i >= interval / 2)) && (
                <span className="axis-label">{label}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
