export function calculateBudgetBreakdown(budget: number, spent: number) {
    return {
        used: Math.min(spent, budget),
        remaining: Math.max(0, budget - spent),
        overBudget: Math.max(0, spent - budget),
    }
}
