// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import MonthlySummary from './MonthlySummary'

vi.mock('./DonutChart', () => ({
    default: ({ data }: { data: { value: number }[] }) =>
        <div role="img" aria-label={`Budget slices ${data.map(slice => slice.value).join(', ')}`} />,
}))

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

it('shows expenses against the selected month’s budget and reports overspending separately', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    vi.stubGlobal('fetch', async (url: string) => {
        const request = new URL(url)
        if (request.pathname.endsWith('/budget')) return Response.json(100)
        return Response.json([
            { amount: request.searchParams.get('month') === '2024-02' ? -125 : -35 },
            { amount: 50 },
        ])
    })

    render(<MonthlySummary userId={1} refresh={0} />)
    const breakdown = within(await screen.findByRole('region', { name: 'Monthly Budget Breakdown' }))
    await breakdown.findByRole('img', { name: 'Budget slices 35, 65' })
    expect(breakdown.getByText('$35.00')).toBeTruthy()
    expect(breakdown.getByText('$65.00')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Year and Month'), { target: { value: '2024-02' } })
    const nextBreakdown = within(await screen.findByRole('region', { name: 'Monthly Budget Breakdown' }))
    await nextBreakdown.findByRole('img', { name: 'Budget slices 100, 0' })
    expect(nextBreakdown.getByText('Over budget by $25.00.')).toBeTruthy()
})
