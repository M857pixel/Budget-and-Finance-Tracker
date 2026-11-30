const requirements = [
    { label: '8–50 characters', test: (password: string) => password.length >= 8 && password.length <= 50 },
    { label: 'An uppercase letter (A–Z)', test: (password: string) => /[A-Z]/.test(password) },
    { label: 'A number (0–9)', test: (password: string) => /[0-9]/.test(password) },
    { label: 'A symbol (such as !, @, or #)', test: (password: string) => /[^\p{L}\p{N}\s]/u.test(password) },
]

export function checkPasswordRequirements(password: string) {
    return requirements.map(({ label, test }) => ({ label, met: test(password) }))
}

export function meetsPasswordRequirements(password: string) {
    return checkPasswordRequirements(password).every(({ met }) => met)
}
