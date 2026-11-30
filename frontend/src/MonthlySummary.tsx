import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { calculateBudgetBreakdown } from './budgetBreakdown'
import EditableAmount from './EditableAmount'
import fitAmount from './fitAmount'
import useEditableAmount from './useEditableAmount'

const DonutChart = lazy(() => import('./DonutChart'))
const dollars = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' })
type MonthlyTotals = { total: number; spent: number }

export default function MonthlySummary({ userId, refresh }: { userId: number; refresh: number }) {
    const [month, setMonth] = useState(() => {
        const today = new Date()
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
    })
    const [result, setResult] = useState<{ request: string; totals?: MonthlyTotals; error?: string } | null>(null)
    const request = `${userId}/${month}/${refresh}`
    const [budgetResult, setBudgetResult] = useState<{ request: string; amount?: number; error?: string } | null>(null)
    const budget = budgetResult?.request === request ? budgetResult : null
    const editor = useEditableAmount({
        request, amount: budget?.amount, onSave: saveBudget,
        onError: (error) => setBudgetResult({ request, amount: budget?.amount, error }),
    })

    useEffect(() => {
        const controller = new AbortController()
        void (async () => {
            try {
                const response = await fetch(`http://${window.location.hostname}:8080/api/users/${userId}/budget?month=${month}`, {
                    credentials: 'include', signal: controller.signal,
                })
                if (!response.ok) throw new Error()
                const amount: unknown = await response.json()
                if (typeof amount !== 'number' || !Number.isFinite(amount)) throw new Error()
                if (!controller.signal.aborted) setBudgetResult({ request, amount })
            } catch {
                if (!controller.signal.aborted) setBudgetResult({ request, error: 'Could not load monthly budget. Please try again.' })
            }
        })()
        return () => controller.abort()
    }, [userId, month, request])

    async function saveBudget(amount: number) {
        try {
            const response = await fetch(`http://${window.location.hostname}:8080/api/users/${userId}/budget?month=${month}`, {
                method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount }),
            })
            if (!response.ok) throw new Error()
            const saved: unknown = await response.json()
            if (typeof saved !== 'number' || !Number.isFinite(saved)) throw new Error()
            setBudgetResult({ request, amount: saved })
        } catch {
            setBudgetResult({ request, amount: budget?.amount, error: 'Could not save monthly budget. Please try again.' })
            throw new Error('Could not save monthly budget.')
        }
    }

    useEffect(() => {
        const controller = new AbortController()
        const loadTotal = async () => {
            try {
                const response = await fetch(`http://${window.location.hostname}:8080/api/users/${userId}/transactions/month?month=${month}`, {
                    credentials: 'include', signal: controller.signal,
                })
                if (!response.ok) throw new Error('Could not load monthly total.')
                const transactions: { amount: number }[] = await response.json()
                let netCents = 0
                let spentCents = 0
                for (const { amount } of transactions) {
                    if (typeof amount !== 'number' || !Number.isFinite(amount)) throw new Error('Invalid transaction amount.')
                    const cents = Math.round(amount * 100)
                    netCents += cents
                    if (cents < 0) spentCents -= cents
                }
                if (!controller.signal.aborted) setResult({ request, totals: { total: netCents / 100, spent: spentCents / 100 } })
            } catch {
                if (!controller.signal.aborted) setResult({ request, error: 'Could not load monthly total. Please try again.' })
            }
        }
        void loadTotal()
        return () => controller.abort()
    }, [userId, month, refresh, request])

    const current = result?.request === request ? result : null
    const total = current?.totals?.total
    const spent = current?.totals?.spent
    const limit = budget?.amount
    const breakdown = spent !== undefined && limit !== undefined ? calculateBudgetBreakdown(limit, spent) : null
    const slices = breakdown && spent !== undefined ? [
        { label: 'Spent', value: breakdown.used, amount: dollars.format(spent), fill: '#a487ff' },
        { label: 'Remaining', value: breakdown.remaining, amount: dollars.format(breakdown.remaining), fill: 'var(--subtext)' },
    ] : null
    const cards = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        const grid = cards.current
        if (!grid) return
        const fitValues = () => {
            grid.querySelectorAll<HTMLElement>('.summary-value').forEach(fitAmount)
        }

        fitValues()
        const observer = new ResizeObserver(fitValues)
        observer.observe(grid)
        return () => observer.disconnect()
    }, [budget?.amount, total, current?.error])

    return (
        <section className="monthly-summary" aria-label="Monthly overview">
            <label className="summary-month" htmlFor="summary-month">Year and Month
                <input id="summary-month" type="month" required value={month} disabled={editor.saving}
                    onChange={(event) => { if (event.target.value) setMonth(event.target.value) }} />
            </label>
            <div className="summary-layout">
                <section className="summary-card budget-breakdown" aria-labelledby="budget-breakdown-title">
                    <h2 id="budget-breakdown-title">Monthly Budget Breakdown</h2>
                    {breakdown && slices && limit !== undefined ? <>
                        {limit > 0 && <div className="budget-breakdown-plot">
                            <Suspense fallback={null}><DonutChart data={slices} height={188} /></Suspense>
                        </div>}
                        <ul>
                            {slices.map(slice => <li key={slice.label}>
                                <span className="budget-swatch" style={{ backgroundColor: slice.fill }} aria-hidden="true" />
                                {slice.label} <strong>{slice.amount}</strong>
                            </li>)}
                        </ul>
                        {limit === 0 ? <p>Set a monthly budget to see the chart.</p>
                            : breakdown.overBudget > 0 && <p>Over budget by {dollars.format(breakdown.overBudget)}.</p>}
                    </> : <p role="status">{budget?.error || current?.error ? 'Unavailable' : 'Loading...'}</p>}
                </section>
                <div className="summary-cards" ref={cards}>
                    <div className="summary-card"><h2>Monthly Budget</h2>
                        <EditableAmount editor={editor} label="Monthly budget" amount={budget?.amount} error={budget?.error} />
                    </div>
                    <div className="summary-card"><h2>Monthly Total</h2>
                        <p className="summary-value" role="status"><span>{total !== undefined
                            ? dollars.format(total)
                            : current?.error ? 'Unavailable' : 'Loading...'}</span></p>
                    </div>
                    <div className="summary-card"><h2>Remaining</h2>
                        <p className="summary-value" role="status"><span>{limit !== undefined && total !== undefined
                            ? dollars.format(limit + total)
                            : budget?.error || current?.error ? 'Unavailable' : 'Loading...'}</span></p>
                    </div>
                </div>
            </div>
            {current?.error && <p role="alert">{current.error}</p>}
        </section>
    )
}

