const requirements = [
    { label: '8–50 characters', test: (password: string) => password.length >= 8 && password.length <= 50 },
    { label: 'An uppercase letter (A–Z)', test: (password: string) => /[A-Z]/.test(password) },
    { label: 'A number (0–9)', test: (password: string) => /[0-9]/.test(password) },
    { label: 'A symbol (such as !, @, or #)', test: (password: string) => /[^\p{L}\p{N}\s]/u.test(password) },
]

export function meetsPasswordRequirements(password: string) {
    return requirements.every(({ test }) => test(password))
}

export default function PasswordRequirements({ password }: { password: string }) {
    return <ul id="password-requirements" className="password-requirements" aria-label="Password requirements">
        {requirements.map(({ label, test }) => {
            const met = test(password)
            return <li key={label} className={met ? 'requirement-met' : 'requirement-unmet'}>
                {met && <span aria-hidden="true">✓ </span>}{label} ({met ? 'met' : 'not met'})
            </li>
        })}
    </ul>
}
