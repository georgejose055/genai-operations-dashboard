'use client'

import { useState, useRef, useEffect } from 'react'
import Papa from 'papaparse'

type Row = Record<string, string | number>

let RechartsLib: any = null

const CHART_TYPES = [
  { value: 'bar',            label: '📊 Bar Chart (Horizontal)' },
  { value: 'column',        label: '📊 Column Chart (Vertical)' },
  { value: 'stacked_bar',   label: '📊 Stacked Bar Chart' },
  { value: 'stacked_column',label: '📊 Stacked Column Chart' },
  { value: 'line',          label: '📈 Line Chart' },
  { value: 'smooth_line',   label: '📈 Smooth Line Chart' },
  { value: 'step_line',     label: '📈 Step Line Chart' },
  { value: 'area',          label: '🏔️ Area Chart' },
  { value: 'stacked_area',  label: '🏔️ Stacked Area Chart' },
  { value: 'pie',           label: '🥧 Pie Chart' },
  { value: 'donut',         label: '🍩 Donut Chart' },
  { value: 'scatter',       label: '🔵 Scatter Plot' },
  { value: 'radar',         label: '🕸️ Radar Chart' },
  { value: 'radial_bar',    label: '🎯 Radial Bar Chart' },
  { value: 'composed',      label: '🔀 Combo Chart (Bar + Line)' },
  { value: 'treemap',       label: '🟦 Treemap' },
  { value: 'funnel',        label: '🔻 Funnel Chart' },
]

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs text-slate-400 block mb-1">{label}</label>
      {children}
    </div>
  )
}

export default function DatasetAnalyzer() {
  const [data, setData] = useState<Row[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [fileName, setFileName] = useState('')
  const [insight, setInsight] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [chartType, setChartType] = useState('column')
  const [xKey, setXKey] = useState('')
  const [yKey, setYKey] = useState('')
  const [y2Key, setY2Key] = useState('')
  const [rechartsReady, setRechartsReady] = useState(false)
  const [chartExplanation, setChartExplanation] = useState('')
  const [explaining, setExplaining] = useState(false)
  const [chartHeight, setChartHeight] = useState(320)
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    import('recharts').then(lib => {
      RechartsLib = lib
      setRechartsReady(true)
    })
  }, [])

  useEffect(() => {
    if (!chartContainerRef.current) return
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const width = entry.contentRect.width
        if (width < 400) setChartHeight(220)
        else if (width < 600) setChartHeight(280)
        else if (width < 900) setChartHeight(320)
        else setChartHeight(400)
      }
    })
    observer.observe(chartContainerRef.current)
    return () => observer.disconnect()
  }, [])

  function handleFile(file: File) {
    setFileName(file.name)
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (result) => {
        const rows = result.data as Row[]
        const cols = Object.keys(rows[0] || {})
        setData(rows)
        setHeaders(cols)
        setInsight('')
        setChartExplanation('')
        const numericCols = cols.filter(c => typeof rows[0][c] === 'number')
        const nonNumericCol = cols.find(c => typeof rows[0][c] !== 'number')
        setXKey(nonNumericCol ?? cols[0])
        setYKey(numericCols[0] ?? cols[1] ?? cols[0])
        setY2Key(numericCols[1] ?? '')
      }
    })
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.name.endsWith('.csv')) handleFile(file)
  }

  async function streamAI(
    prompt: string,
    setter: React.Dispatch<React.SetStateAction<string>>,
    setLoading: React.Dispatch<React.SetStateAction<boolean>>
  ) {
    setLoading(true)
    setter('')
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: prompt }] })
      })
      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      if (!reader) return
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        setter(prev => prev + decoder.decode(value))
      }
    } finally {
      setLoading(false)
    }
  }

  function analyzeWithAI() {
    if (!data.length) return
    const summary = `Dataset: ${fileName}
Rows: ${data.length}
Columns: ${headers.join(', ')}
First 3 rows: ${JSON.stringify(data.slice(0, 3))}
Last 3 rows: ${JSON.stringify(data.slice(-3))}`
    streamAI(
      `Analyze this dataset and provide: 1) Key patterns or trends, 2) Notable observations, 3) Recommended visualizations, 4) Any data quality issues. Be concise and specific.\n\n${summary}`,
      setInsight,
      setStreaming
    )
  }

  function explainChart() {
    if (!data.length || !xKey || !yKey) return
    const chartData = data.slice(0, 20)
    const values = chartData.map(r => ({ x: r[xKey], y: r[yKey] }))
    const maxVal = chartData.reduce((a, b) => (Number(b[yKey]) > Number(a[yKey]) ? b : a), chartData[0])
    const minVal = chartData.reduce((a, b) => (Number(b[yKey]) < Number(a[yKey]) ? b : a), chartData[0])
    const chartLabel = CHART_TYPES.find(c => c.value === chartType)?.label ?? chartType
    streamAI(
      `I have a ${chartLabel} with:
- X Axis: "${xKey}"
- Y Axis: "${yKey}"
- Chart data (first 20 rows): ${JSON.stringify(values)}
- Highest value: ${xKey}="${maxVal[xKey]}" with ${yKey}=${maxVal[yKey]}
- Lowest value: ${xKey}="${minVal[xKey]}" with ${yKey}=${minVal[yKey]}

Explain this chart in simple terms: what it shows, what the peak and lowest points mean, any visible trend, and one key takeaway. Keep it under 120 words.`,
      setChartExplanation,
      setExplaining
    )
  }

  function renderChart() {
    if (!rechartsReady || !RechartsLib) {
      return <p className="text-slate-500 text-sm text-center py-10">Loading chart library...</p>
    }
    if (!xKey || !yKey) return null

    const {
      ResponsiveContainer, BarChart, Bar, LineChart, Line,
      AreaChart, Area, PieChart, Pie, Cell,
      ScatterChart, Scatter, RadarChart, Radar,
      PolarGrid, PolarAngleAxis, PolarRadiusAxis,
      RadialBarChart, RadialBar, ComposedChart,
      Treemap, FunnelChart, Funnel, LabelList,
      XAxis, YAxis, CartesianGrid, Tooltip, Legend
    } = RechartsLib

    const chartData = data.slice(0, 20)
    const COLORS = [
      '#3b82f6','#8b5cf6','#10b981','#f59e0b',
      '#ef4444','#06b6d4','#f97316','#84cc16',
      '#ec4899','#6366f1'
    ]
    const tooltipStyle = {
      backgroundColor: '#1e293b',
      border: '1px solid #475569',
      color: '#e2e8f0',
      borderRadius: '8px'
    }
    const axisStyle = { fill: '#94a3b8', fontSize: 11 }
    const gridStyle = { strokeDasharray: '3 3', stroke: '#334155' }
    const margin = { top: 10, right: 24, left: 0, bottom: 60 }
    const commonProps = { data: chartData, margin }

    switch (chartType) {

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 10, right: 24, left: 80, bottom: 10 }}
            >
              <CartesianGrid {...gridStyle} />
              <XAxis type="number" tick={axisStyle} />
              <YAxis
                type="category"
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                width={75}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Bar dataKey={yKey} fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )

      case 'column':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Bar dataKey={yKey} fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )

      case 'stacked_bar':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 10, right: 24, left: 80, bottom: 10 }}
            >
              <CartesianGrid {...gridStyle} />
              <XAxis type="number" tick={axisStyle} />
              <YAxis
                type="category"
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                width={75}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Bar dataKey={yKey} stackId="a" fill="#3b82f6" />
              {y2Key && (
                <Bar dataKey={y2Key} stackId="a" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        )

      case 'stacked_column':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Bar dataKey={yKey} stackId="a" fill="#3b82f6" />
              {y2Key && (
                <Bar dataKey={y2Key} stackId="a" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        )

      case 'line':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <LineChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Line
                type="linear"
                dataKey={yKey}
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              {y2Key && (
                <Line
                  type="linear"
                  dataKey={y2Key}
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )

      case 'smooth_line':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <LineChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Line
                type="monotone"
                dataKey={yKey}
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              {y2Key && (
                <Line
                  type="monotone"
                  dataKey={y2Key}
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )

      case 'step_line':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <LineChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Line
                type="step"
                dataKey={yKey}
                stroke="#f97316"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              {y2Key && (
                <Line
                  type="step"
                  dataKey={y2Key}
                  stroke="#ec4899"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <AreaChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Area
                type="monotone"
                dataKey={yKey}
                stroke="#3b82f6"
                fill="#3b82f620"
                strokeWidth={2}
              />
              {y2Key && (
                <Area
                  type="monotone"
                  dataKey={y2Key}
                  stroke="#8b5cf6"
                  fill="#8b5cf620"
                  strokeWidth={2}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )

      case 'stacked_area':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <AreaChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Area
                type="monotone"
                dataKey={yKey}
                stackId="1"
                stroke="#3b82f6"
                fill="#3b82f640"
                strokeWidth={2}
              />
              {y2Key && (
                <Area
                  type="monotone"
                  dataKey={y2Key}
                  stackId="1"
                  stroke="#8b5cf6"
                  fill="#8b5cf640"
                  strokeWidth={2}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey={yKey}
                nameKey={xKey}
                cx="50%"
                cy="50%"
                outerRadius="70%"
                label={({ name, percent }: any) =>
                  `${name} (${(percent * 100).toFixed(0)}%)`
                }
                labelLine
              >
                {chartData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
            </PieChart>
          </ResponsiveContainer>
        )

      case 'donut':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey={yKey}
                nameKey={xKey}
                cx="50%"
                cy="50%"
                innerRadius="40%"
                outerRadius="70%"
                label={({ name, percent }: any) =>
                  `${name} (${(percent * 100).toFixed(0)}%)`
                }
              >
                {chartData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
            </PieChart>
          </ResponsiveContainer>
        )

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <ScatterChart margin={margin}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey={xKey} name={xKey} tick={axisStyle} />
              <YAxis dataKey={yKey} name={yKey} tick={axisStyle} />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ strokeDasharray: '3 3' }}
              />
              <Scatter name={yKey} data={chartData} fill="#3b82f6" />
            </ScatterChart>
          </ResponsiveContainer>
        )

      case 'radar':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
              <PolarGrid stroke="#334155" />
              <PolarAngleAxis
                dataKey={xKey}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
              />
              <PolarRadiusAxis tick={{ fill: '#64748b', fontSize: 9 }} />
              <Radar
                name={yKey}
                dataKey={yKey}
                stroke="#3b82f6"
                fill="#3b82f6"
                fillOpacity={0.3}
              />
              {y2Key && (
                <Radar
                  name={y2Key}
                  dataKey={y2Key}
                  stroke="#8b5cf6"
                  fill="#8b5cf6"
                  fillOpacity={0.3}
                />
              )}
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
            </RadarChart>
          </ResponsiveContainer>
        )

      case 'radial_bar':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="10%"
              outerRadius="90%"
              data={chartData}
            >
              <RadialBar
                label={{ fill: '#94a3b8', position: 'insideStart', fontSize: 10 }}
                background
                dataKey={yKey}
              >
                {chartData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </RadialBar>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
            </RadialBarChart>
          </ResponsiveContainer>
        )

      case 'composed':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <ComposedChart {...commonProps}>
              <CartesianGrid {...gridStyle} />
              <XAxis
                dataKey={xKey}
                tick={{ ...axisStyle, fontSize: 10 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={axisStyle} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8' }} />
              <Bar dataKey={yKey} fill="#3b82f640" stroke="#3b82f6" radius={[4, 4, 0, 0]} />
              {y2Key && (
                <Line
                  type="monotone"
                  dataKey={y2Key}
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )

      case 'treemap':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <Treemap
              data={chartData}
              dataKey={yKey}
              nameKey={xKey}
              aspectRatio={4 / 3}
              stroke="#0f172a"
              content={({ x, y, width, height, name, value, index }: any) => (
                <g>
                  <rect
                    x={x} y={y} width={width} height={height}
                    fill={COLORS[index % COLORS.length]}
                    stroke="#0f172a"
                    strokeWidth={2}
                    rx={4}
                  />
                  {width > 40 && height > 25 && (
                    <text
                      x={x + width / 2}
                      y={y + height / 2}
                      textAnchor="middle"
                      fill="#fff"
                      fontSize={11}
                      fontWeight="500"
                    >
                      {String(name).length > 12
                        ? String(name).slice(0, 12) + '…'
                        : name}
                    </text>
                  )}
                  {width > 40 && height > 42 && (
                    <text
                      x={x + width / 2}
                      y={y + height / 2 + 16}
                      textAnchor="middle"
                      fill="#ffffffaa"
                      fontSize={10}
                    >
                      {value}
                    </text>
                  )}
                </g>
              )}
            />
          </ResponsiveContainer>
        )

      case 'funnel':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <FunnelChart>
              <Tooltip contentStyle={tooltipStyle} />
              <Funnel dataKey={yKey} data={chartData} isAnimationActive>
                {chartData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
                <LabelList
                  position="center"
                  fill="#fff"
                  stroke="none"
                  dataKey={xKey}
                  fontSize={11}
                />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        )

      default:
        return (
          <p className="text-slate-500 text-sm text-center py-10">
            Select a chart type above.
          </p>
        )
    }
  }

  const numericHeaders = headers.filter(
    h => data.length && typeof data[0][h] === 'number'
  )
  const needsY2 = [
    'stacked_bar','stacked_column','stacked_area','composed',
    'radar','line','smooth_line','step_line','area'
  ].includes(chartType)

  const selectClass =
    'bg-slate-800 border border-slate-600 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-blue-500'

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 mt-6">
      <h2 className="text-lg font-semibold text-white mb-4">📊 Dataset Analyzer</h2>

      {/* Upload Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-slate-800 transition-all mb-5"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        {fileName ? (
          <p className="text-green-400 font-medium">
            ✓ {fileName} — {data.length} rows loaded
          </p>
        ) : (
          <>
            <p className="text-2xl mb-2">📂</p>
            <p className="text-slate-300 text-sm font-medium">
              Drag & drop a CSV file here
            </p>
            <p className="text-slate-500 text-xs mt-1">or click to browse</p>
          </>
        )}
      </div>

      {data.length > 0 && (
        <>
          {/* Stats Bar */}
          <div className="flex gap-4 mb-5 flex-wrap">
            {[
              { label: 'Rows', value: data.length, color: 'text-white' },
              { label: 'Columns', value: headers.length, color: 'text-white' },
              { label: 'Numeric Cols', value: numericHeaders.length, color: 'text-green-400' },
            ].map(s => (
              <div
                key={s.label}
                className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-center"
              >
                <p className="text-xs text-slate-400">{s.label}</p>
                <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
              </div>
            ))}
            <div className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-center">
              <p className="text-xs text-slate-400">File</p>
              <p className="text-xs font-medium text-blue-400 mt-1 truncate max-w-[140px]">
                {fileName}
              </p>
            </div>
          </div>

          {/* Data Preview */}
          <div className="mb-5 overflow-x-auto">
            <p className="text-xs text-slate-400 mb-2">📋 Preview — first 5 rows</p>
            <table className="w-full text-xs text-slate-300 border-collapse">
              <thead>
                <tr>
                  {headers.map(h => (
                    <th
                      key={h}
                      className="text-left px-3 py-2 bg-slate-800 border border-slate-700 text-blue-400 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 5).map((row, i) => (
                  <tr
                    key={i}
                    className={i % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/50'}
                  >
                    {headers.map(h => (
                      <td
                        key={h}
                        className="px-3 py-1.5 border border-slate-700 whitespace-nowrap"
                      >
                        {String(row[h] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Chart Controls */}
          <div className="flex flex-wrap gap-3 mb-4 items-end">
            <Field label="Chart Type">
              <select
                value={chartType}
                onChange={e => setChartType(e.target.value)}
                className={`${selectClass} max-w-[230px]`}
              >
                {CHART_TYPES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </Field>

            {!['pie','donut','treemap','funnel','radial_bar'].includes(chartType) && (
              <Field label="X Axis">
                <select
                  value={xKey}
                  onChange={e => setXKey(e.target.value)}
                  className={selectClass}
                >
                  {headers.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </Field>
            )}

            <Field label="Y Axis (numeric)">
              <select
                value={yKey}
                onChange={e => setYKey(e.target.value)}
                className={selectClass}
              >
                {(numericHeaders.length > 0 ? numericHeaders : headers).map(h => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </Field>

            {needsY2 && (
              <Field label="Y2 Axis (optional)">
                <select
                  value={y2Key}
                  onChange={e => setY2Key(e.target.value)}
                  className={selectClass}
                >
                  <option value="">— None —</option>
                  {(numericHeaders.length > 0 ? numericHeaders : headers).map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </Field>
            )}

            <button
              onClick={analyzeWithAI}
              disabled={streaming}
              className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              {streaming ? '🤖 Analyzing...' : '🤖 Analyze with AI'}
            </button>
          </div>

          {/* Chart */}
          <div
            ref={chartContainerRef}
            className="bg-slate-800 rounded-xl p-4 mb-4 border border-slate-700 w-full"
          >
            <p className="text-xs text-slate-400 mb-3">
              Showing first 20 rows · X:{' '}
              <span className="text-blue-400">{xKey}</span> · Y:{' '}
              <span className="text-blue-400">{yKey}</span>
              {y2Key && (
                <> · Y2: <span className="text-purple-400">{y2Key}</span></>
              )}
            </p>
            {renderChart()}
          </div>

          {/* Explain Chart Button */}
          <div className="flex justify-end mb-5">
            <button
              onClick={explainChart}
              disabled={explaining}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              {explaining ? '💬 Explaining...' : '💬 Explain this chart'}
            </button>
          </div>

          {/* Chart Explanation */}
          {chartExplanation && (
            <div className="rounded-xl bg-slate-800 border border-blue-800 p-4 mb-5">
              <p className="text-xs text-blue-400 font-semibold mb-2">
                💬 Chart Explanation
              </p>
              <p className="text-sm text-slate-200 leading-relaxed">
                {chartExplanation}
              </p>
              {explaining && (
                <span className="inline-block w-1.5 h-4 bg-blue-400 animate-pulse ml-1 align-middle" />
              )}
            </div>
          )}

          {/* AI Full Dataset Analysis */}
          {insight && (
            <div className="rounded-xl bg-slate-800 border border-purple-800 p-5">
              <p className="text-xs text-purple-400 font-semibold mb-3">
                🤖 AI Analysis
              </p>
              <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                {insight}
              </p>
              {streaming && (
                <span className="inline-block w-1.5 h-4 bg-purple-400 animate-pulse ml-1 align-middle" />
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}