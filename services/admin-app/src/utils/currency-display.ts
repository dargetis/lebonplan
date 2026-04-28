export function getCurrencyDisplayLabel(currency?: string | null): string {
    if (!currency) {
        return 'FCFA';
    }

    return currency.toUpperCase() === 'XAF' ? 'FCFA' : currency;
}
