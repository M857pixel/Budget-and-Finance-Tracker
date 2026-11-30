# PocketLedger BDD example

```text
frontend/
  src/passwordRules.ts                     Password rules
  src/budgetBreakdown.ts                   Budget calculation
  features/password.feature                Password checklist scenario
  features/monthly-budget.feature          Monthly budget scenario
  features/steps/                          Step definitions
```

From the repository root or the `frontend` folder, run `./bdd` in PowerShell with Node.js 24.

The terminal prints `PASS` beside each successful step and ends with `2 features passed, 2 scenarios passed, 5 steps passed`.

1. In `password.feature`, change `"Password1"` to `"Password1!"` on the first `When` line and run `./bdd` again. The step expecting the symbol requirement to be unmet should fail. Restore `"Password1"` afterward.
2. In `monthly-budget.feature`, change `$35` to `$40` on the `Given` line and run `./bdd` again. The step expecting $65 remaining should fail. Change the expected amount to $60 to make it pass again.
