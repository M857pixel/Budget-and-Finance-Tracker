import { readFileSync } from 'node:fs'
import { budgetSteps } from './steps/monthly-budget.steps.ts'
import { passwordSteps } from './steps/password.steps.ts'

export type Step = [pattern: RegExp, run: (...values: string[]) => void]

const features = [
    { file: 'password.feature', steps: passwordSteps },
    { file: 'monthly-budget.feature', steps: budgetSteps },
]

let scenarios = 0
let passedSteps = 0

try {
    for (const { file, steps } of features) {
        const lines = readFileSync(new URL(file, import.meta.url), 'utf8').split(/\r?\n/)
        for (const rawLine of lines) {
            const line = rawLine.trim()
            if (!line || line.startsWith('#')) continue
            if (line.startsWith('Feature:')) {
                console.log(line)
                continue
            }
            if (line.startsWith('Scenario:')) {
                scenarios++
                continue
            }

            try {
                const step = steps.find(([pattern]) => pattern.test(line))
                if (!step) throw new Error('No matching step definition.')
                const [pattern, run] = step
                run(...pattern.exec(line)!.slice(1))
                passedSteps++
                console.log(`  PASS ${line}`)
            } catch (error) {
                throw new Error(`${file}\n${line}\n${(error as Error).message}`)
            }
        }
    }
    console.log(`${features.length} features passed, ${scenarios} scenarios passed, ${passedSteps} steps passed`)
} catch (error) {
    console.error(`FAIL ${(error as Error).message}`)
    process.exitCode = 1
}
