import { memo, useMemo } from 'react'
import { PieChart, Pie, Cell } from 'recharts'

function ProgressDonut({ percent = 0, size = 140 }) {
  const filled = Math.min(100, Math.max(0, percent))
  const data = useMemo(
    () => [
      { value: filled },
      { value: 100 - filled },
    ],
    [filled]
  )

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <PieChart width={size} height={size}>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={size * 0.34}
          outerRadius={size * 0.46}
          startAngle={90}
          endAngle={-270}
          dataKey="value"
          strokeWidth={0}
          isAnimationActive={false}
        >
          <Cell fill="var(--color-primary)" />
          <Cell fill="var(--color-primary-soft)" />
        </Pie>
      </PieChart>

      {/* Centered label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none select-none">
        <span
          className="text-[var(--color-text-main)] font-bold leading-none tabular-nums"
          style={{ fontSize: Math.round(size * 0.21) }}
        >
          {filled}%
        </span>
        <span
          className="text-[var(--color-text-muted)] leading-none mt-1"
          style={{ fontSize: Math.round(size * 0.095) }}
        >
          weekly
        </span>
      </div>
    </div>
  )
}

export default memo(ProgressDonut)
