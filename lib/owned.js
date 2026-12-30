// The tables that hold each account's own records: used for "Download my data" and the
// owner view's record counts (see @pillar/core/account and @pillar/core/admin).
/** @type {import('@pillar/core/db').OwnedTable[]} */
export const OWNED = [
  { key: 'gateways', label: 'Gateways', table: 'fx_gateways' },
  { key: 'scenarios', label: 'Scenarios', table: 'fx_scenarios' },
  { key: 'rates', label: 'Exchange rates', table: 'fx_rates' },
];
