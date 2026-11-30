import assert from 'node:assert/strict'
import { checkPasswordRequirements } from '../../src/passwordRules.ts'
import type { Step } from '../run-bdd.ts'

let unmet: string[]

export const passwordSteps: Step[] = [
    [/^When I check the password "([^"]*)"$/, password => {
        unmet = checkPasswordRequirements(password).filter(rule => !rule.met).map(rule => rule.label)
    }],
    [/^Then only the symbol requirement is unmet$/, () => {
        assert.equal(unmet.length, 1)
        assert.match(unmet[0], /^A symbol/)
    }],
]
