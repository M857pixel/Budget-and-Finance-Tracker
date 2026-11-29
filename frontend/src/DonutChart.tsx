import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { ChartTooltipContent } from './components/charts/charts-base'

export type DonutSlice = { label: string; value: number; fill: string; amount?: string }

export default function DonutChart({ data, height = 250 }: { data: DonutSlice[]; height?: number }) {
    return <ResponsiveContainer width="100%" height={height}>
        <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="55%" outerRadius="80%" isAnimationActive={false}>
                {data.map(point => <Cell key={point.label} fill={point.fill} />)}
            </Pie>
            <Tooltip content={ChartTooltipContent} />
        </PieChart>
    </ResponsiveContainer>
}
