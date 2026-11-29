import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, LabelList, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import type { Diagram } from './ConversationDiagram'
import { ChartActiveDot, ChartTooltipContent } from './components/charts/charts-base'

export type ChartType = 'donut' | 'bar' | 'line'
export type AnalysisResult = {
    action: string; result: string; chart: ChartType | null
    startDate: string | null; endDate: string | null; category: string | null
    data: { label: string; amount: string }[]; total: string | null; empty: boolean
    diagram?: Diagram | null
    preview?: { confirmationToken: string; changes: { transactionId: number; name: string; from: string | null; to: string }[] }
}
const colors = ['#7f56d9', '#1570ef', '#079455', '#dc6803', '#dd2590', '#444ce7', '#667085']
const formatAmount = (value: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value)
const renderLineLabel = (props: {
    x?: string | number; y?: string | number
    value?: unknown; width?: string | number
}) => {
    const { x = 0, y = 0, value, width = 0 } = props
    if (value == null || Number(value) === 0) return null
    const px = Number(x), py = Number(y), pw = Number(width)
    const nearLeftEdge = px < 100
    const nearRightEdge = px > pw - 100
    return <text x={nearLeftEdge ? px : nearRightEdge ? px + 10 : px} y={py - 8} textAnchor={nearLeftEdge ? 'start' : nearRightEdge ? 'end' : 'middle'}
                 dominantBaseline="text-after-edge" fontSize={11} fill="#667085">
        {formatAmount(Number(value))}</text>
}
const RADIAN = Math.PI / 180
const donutLabel = (props: {
    cx?: string | number; cy?: string | number
    midAngle?: number; outerRadius?: string | number; value?: unknown
}) => {
    const cx = Number(props.cx ?? 0)
    const cy = Number(props.cy ?? 0)
    const midAngle = Number(props.midAngle ?? 0)
    const outerRadius = Number(props.outerRadius ?? 0)
    if (props.value == null) return null
    const radius = outerRadius + 6
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)
    return <text x={x} y={y} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize={11} fill="#667085">
        {formatAmount(Number(props.value))}
    </text>
}


export default function AnalysisChart({ result, chart }: { result: AnalysisResult; chart: ChartType }) {
    if (!result.chart) return null
    // Float conversion is only for plotting; exact backend decimal strings remain in the table and tooltip.
    const data = result.data.map(point => ({ ...point, value: Number(point.amount) }))
    const showChart = data.some(point => point.value !== 0)
    const unsupportedDonut = chart === 'donut' && data.some(point => point.value < 0)
    return <section className="analysis-card" aria-label="Financial analysis chart">
        <h3>{result.action.replaceAll('_', ' ')}</h3>
        <p className="analysis-period">{result.startDate && result.endDate ? `${result.startDate} – ${result.endDate} · Ledger currency` : 'Full ledger · Ledger currency'}</p>
        {unsupportedDonut ? <p>Use a bar or line chart for values below zero.</p> : showChart ? <div className="analysis-plot" role="img" aria-label={`${chart} chart. Exact values are in the table below.`}>
            <ResponsiveContainer width="100%" height={250}>
                {chart === 'donut' ? <PieChart>
                    <Pie data={data} dataKey="value" nameKey="label" innerRadius="55%" outerRadius="80%" isAnimationActive={false} labelLine={false} label={donutLabel}>
                        {data.map((point, i) => <Cell key={point.label} fill={colors[i % colors.length]} />)}
                    </Pie>
                    <Tooltip content={ChartTooltipContent} />
                </PieChart> : chart === 'bar' ? <BarChart data={data} margin={{ top: 24, left: 4, right: 12, bottom: 24 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis width={65} tick={{ fontSize: 11 }} />
                    <Tooltip content={ChartTooltipContent} /><Bar dataKey="value" name="Amount" fill={colors[0]} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                    <LabelList dataKey="value" position="top" fontSize={11} formatter={(value) => formatAmount(Number(value))} />
                </Bar>
                </BarChart> : <LineChart data={data} margin={{ top: 24, left: 4, right: 12, bottom: 24 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis width={65} tick={{ fontSize: 11 }} />
                    <Tooltip content={ChartTooltipContent} /><Line type="linear" dataKey="value" name="Amount" stroke={colors[0]} strokeWidth={2}
                                                                   activeDot={<ChartActiveDot />} isAnimationActive={false}>
                    <LabelList dataKey="value" content={renderLineLabel} />
                </Line>
                </LineChart>}
            </ResponsiveContainer>
        </div> : <p>No matching amounts to chart.</p>}
        <details><summary>Exact chart values</summary>
            <table><caption>Amounts calculated by PocketLedger</caption><thead><tr><th scope="col">Group</th><th scope="col">Amount</th></tr></thead>
                <tbody>{result.data.map(point => <tr key={point.label}><th scope="row">{point.label}</th><td>{point.amount}</td></tr>)}</tbody>
            </table>
        </details>
    </section>
}