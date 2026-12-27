export const APP = {
  id: 'fintech-fx-simulator',
  name: 'Gateway Cost Lab',
  icon: '💱',
  tagline: 'Payment fees & JMD/USD settlement',
  headline: 'See what every payment really costs you, in JMD and USD.',
  lede:
    'Compare Caribbean and global payment gateways side by side. Model processing fees, ' +
    'FX spreads, bank conversion and settlement delays for your own sales mix, track ' +
    'the exchange rate, and see when cash lands.',
  features: [
    'Side-by-side fee and FX comparison for any ticket size',
    'Your own gateway profiles, fully editable',
    'Saved scenarios for each line of business',
    'JMD/USD rate log with history chart',
    'Settlement calendar showing when cash arrives',
  ],
  brand: '#047857',
  brand2: '#065f46',
  soft: '#e7f6ef',
  disclaimer:
    'Concept app. Gateway names, fees and rates are fictional examples, not quotes from real providers.',
  nav: [
    { href: '/', label: 'Compare' },
    { href: '/scenarios', label: 'Scenarios' },
    { href: '/gateways', label: 'Gateways' },
    { href: '/rates', label: 'FX rates' },
    { href: '/settlement', label: 'Settlement' },
  ],
};
