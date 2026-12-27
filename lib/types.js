// Shapes of the records this app reads and sends (type checking only; nothing here runs).

/** @typedef {'JMD' | 'USD'} Cur */
/** @typedef {'Both' | Cur} Cur3 */

/**
 * A payment gateway and its fees.
 * @typedef {object} Gateway
 * @property {number} id
 * @property {string} name
 * @property {string} kind
 * @property {number} pct processing fee, % of the charge
 * @property {number} fixed_usd fixed fee per charge, US$
 * @property {number} fx_spread % taken when it converts currency
 * @property {number} monthly_usd
 * @property {number} settle_days
 * @property {Cur3} accepts currencies it can charge in
 * @property {Cur3} settles currencies it pays out in
 * @property {boolean} active
 * @property {number} position
 */

/**
 * A pricing scenario: what is charged, in which currency, how often.
 * @typedef {object} Scenario
 * @property {number} id
 * @property {string} name
 * @property {Cur} charge
 * @property {Cur} settle
 * @property {number} ticket
 * @property {number} volume charges a month
 * @property {'latest' | 'fixed'} rate_mode
 * @property {number} fixed_rate
 * @property {number} bank_pct
 * @property {number} coc_pct cost of capital, % a year
 * @property {string} notes
 * @property {string} updated_at
 */

/** The fee settings calc() reads from a gateway. */
/** @typedef {Pick<Gateway, 'pct' | 'fixed_usd' | 'fx_spread' | 'monthly_usd' | 'settle_days' | 'accepts' | 'settles'>} GatewayFees */

/** @typedef {{ id: number, day: string, usd_jmd: number, source: string }} Rate */

/**
 * What calc() needs from a scenario, with the exchange rate it uses.
 * @typedef {{ charge: Cur, settle: Cur, rate: number, bank_pct: number, coc_pct: number, volume: number }} CalcScenario
 */

/**
 * The cost of one charge through one gateway, in the settlement currency.
 * @typedef {object} Cost
 * @property {undefined} [na]
 * @property {number} gross
 * @property {number} proc
 * @property {number} fixed
 * @property {number} fx
 * @property {number} bank
 * @property {number} monthly
 * @property {number} float
 * @property {number} cost
 * @property {number} net
 * @property {number} eff cost as a share of the charge
 * @property {Cur} payoutCur
 */
/** A gateway that can't take the charge, and why. */
/** @typedef {{ na: `Does not accept ${Cur}` }} NotAvailable */
/** @typedef {Cost | NotAvailable} CalcResult */

export {};
