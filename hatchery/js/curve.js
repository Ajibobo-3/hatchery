/*
 * Pump.fun's published bonding-curve maths, applied to a coin paired with BAWK.
 *
 * A SOL launch starts with 30 virtual SOL against 1,073,000,000 virtual tokens,
 * and sells 793,100,000 of a 1,000,000,000 supply before it graduates. For a
 * coin paired with another pump.fun coin, the program sets the starting reserve
 * so the launch is worth about the same, measured in the paired coin.
 */
(function (root) {
  'use strict';
  const SUPPLY = 1e9, VIRTUAL = 1073e6, FOR_SALE = 793.1e6, START_SOL = 30, FEE = 0.0125;

  /** bawkInSol: the price of one BAWK in SOL. */
  function curve(bawkInSol) {
    const reserve = START_SOL / bawkInSol, K = reserve * VIRTUAL;
    const full = K / (VIRTUAL - FOR_SALE) - reserve; // BAWK in the curve when it graduates
    const priceAt = sold => K / (VIRTUAL - sold) ** 2;
    return {
      reserve, full, priceAt,
      fullWithFee: full * (1 + FEE),
      startCap: priceAt(0) * SUPPLY, endCap: priceAt(FOR_SALE) * SUPPLY,
      /** Spend `paid` BAWK, fee included, after `sold` tokens have already gone. */
      buy(paid, sold = 0) {
        const inCurve = K / (VIRTUAL - sold), net = Math.max(0, paid) / (1 + FEE);
        const got = Math.min(FOR_SALE - sold, (VIRTUAL - sold) - K / (inCurve + net)), after = sold + got;
        const spent = (K / (VIRTUAL - after) - inCurve) * (1 + FEE);
        return { got, sold: after, spent, fee: spent - spent / (1 + FEE), share: got / SUPPLY, price: priceAt(after), cap: priceAt(after) * SUPPLY, done: after >= FOR_SALE - 1 };
      },
    };
  }
  const api = { curve, SUPPLY, VIRTUAL, FOR_SALE, START_SOL, FEE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Curve = api;
})(typeof self !== 'undefined' ? self : globalThis);
