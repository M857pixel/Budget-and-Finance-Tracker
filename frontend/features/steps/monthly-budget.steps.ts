import assert from 'node:assert/strict'
import { calculateBudgetBreakdown } from '../../src/budgetBreakdown.ts'
import type { Step } from '../run-bdd.ts'

let budget: number
let spent: number
let remaining: number

export const budgetSteps: Step[] = [
    [/^Given my monthly budget is \$(\d+) and I spent \$(\d+)$/, (monthlyBudget, amountSpent) => {
        budget = Number(monthlyBudget)
        spent = Number(amountSpent)
    }],
    [/^When I calculate the remaining budget$/, () => {
        remaining = calculateBudgetBreakdown(budget, spent).remaining
    }],
    [/^Then the remaining budget is \$(\d+)$/, expected => {
        assert.equal(remaining, Number(expected))
    }],
]
