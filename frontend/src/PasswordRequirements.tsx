import { checkPasswordRequirements } from './passwordRules'

export default function PasswordRequirements({ password }: { password: string }) {
    return <ul id="password-requirements" className="password-requirements" aria-label="Password requirements">
        {checkPasswordRequirements(password).map(({ label, met }) => (
            <li key={label} className={met ? 'requirement-met' : 'requirement-unmet'}>
                {met && <span aria-hidden="true">✓ </span>}{label} ({met ? 'met' : 'not met'})
            </li>
        ))}
    </ul>
}
