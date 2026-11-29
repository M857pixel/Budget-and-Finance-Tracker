export default function fitAmount(value: HTMLElement) {
    value.style.removeProperty('--fitted-amount-size')
    const label = value.firstElementChild
    if (!label || value.clientWidth === 0) return

    const overflow = label.scrollWidth - label.clientWidth
    if (overflow <= 0) return

    const size = parseFloat(getComputedStyle(value).fontSize)
    const fittedSize = size * value.clientWidth / (value.clientWidth + overflow + 1)
    value.style.setProperty('--fitted-amount-size', `${fittedSize}px`)
}
