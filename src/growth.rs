//! e and exponential growth: growth whose rate is in proportion to the amount there is.
//!
//! £1 at a yearly rate r (1 = 100 %), paid in n equal parts through the year, is worth (1 + r ÷ n)ⁿ after one
//! year and (1 + r ÷ n)^(n·t) after t years. As n grows this settles on e^(r·t), with e = 2.71828…; for r = 1
//! and t = 1 that is e itself (Jacob Bernoulli's question, 1683). Here n = 0 stands for "every instant".
//!
//! The curve aˣ has a slope that is the same multiple of its height at every x: slope = ln(a)·aˣ. The number
//! e is the base for which that multiple is exactly 1. Doubling takes ln 2 ÷ r = 0.693 ÷ r years (the rule
//! of 70), and a negative rate gives decay with a half-life of the same length.
use wasm_bindgen::prelude::*;

/// The most balances `balances` returns.
pub const MAX_STEPS: usize = 20_000;

/// The number e = 2.718281828…
#[wasm_bindgen]
pub fn e_number() -> f64 { std::f64::consts::E }

/// What 1 becomes after `years` at yearly rate `rate` (1 = 100 %), paid `n` times a year: (1 + rate ÷ n)^(n·years).
/// n = 0 means every instant: e^(rate·years).
#[wasm_bindgen]
pub fn compound(rate: f64, n: u32, years: f64) -> f64 {
    if n == 0 { return (rate * years).exp(); }
    let n = n as f64;
    (1.0 + rate / n).powf(n * years)
}

/// The balance at time t (in years) when interest is paid n times a year: it only changes on the payment
/// days, so this is a staircase. n = 0 is the smooth curve e^(rate·t).
#[wasm_bindgen]
pub fn balance_at(rate: f64, n: u32, t: f64) -> f64 {
    if n == 0 { return (rate * t).exp(); }
    let paid = (t * n as f64 + 1e-9).floor().max(0.0);
    (1.0 + rate / n as f64).powf(paid)
}

/// The balances after 0, 1, 2, … payments, up to `years` (n payments a year, n ≥ 1): each is the one before
/// times (1 + rate ÷ n). At most MAX_STEPS + 1 numbers.
#[wasm_bindgen]
pub fn balances(rate: f64, n: u32, years: f64) -> Vec<f64> {
    let n = n.max(1);
    let steps = ((n as f64 * years + 1e-9).floor().max(0.0) as usize).min(MAX_STEPS);
    let f = 1.0 + rate / n as f64;
    let mut out = Vec::with_capacity(steps + 1);
    let mut b = 1.0;
    out.push(b);
    for _ in 0..steps { b *= f; out.push(b); }
    out
}

/// What 1 becomes with interest on the original 1 only (no interest on interest): the straight line 1 + rate·t.
#[wasm_bindgen]
pub fn simple(rate: f64, t: f64) -> f64 { 1.0 + rate * t }

/// The height of the curve aˣ.
#[wasm_bindgen]
pub fn power(a: f64, x: f64) -> f64 { a.powf(x) }

/// The slope of the line through the points of aˣ at x and at x + h: (a^(x + h) − aˣ) ÷ h.
#[wasm_bindgen]
pub fn secant_slope(a: f64, x: f64, h: f64) -> f64 { (a.powf(x + h) - a.powf(x)) / h }

/// (aʰ − 1) ÷ h: the secant slope of aˣ divided by its height, which does not depend on x.
/// As h shrinks it settles on ln a. Uses exp_m1 so that tiny h stays accurate.
#[wasm_bindgen]
pub fn ratio_h(a: f64, h: f64) -> f64 { (h * a.ln()).exp_m1() / h }

/// The slope of aˣ divided by its height, at every x: the natural logarithm ln a. It is 1 exactly when a = e.
#[wasm_bindgen]
pub fn slope_ratio(a: f64) -> f64 { a.ln() }

/// The slope of aˣ at x: ln(a)·aˣ.
#[wasm_bindgen]
pub fn slope(a: f64, x: f64) -> f64 { a.ln() * a.powf(x) }

/// How long growth at 100 % a year, every instant, takes to turn 1 into x: the natural logarithm ln x.
#[wasm_bindgen]
pub fn time_to_reach(rate: f64, x: f64) -> f64 { x.ln() / rate }

/// The years to double (rate > 0) or to halve (rate < 0) when the growth is every instant: ln 2 ÷ |rate|.
#[wasm_bindgen]
pub fn doubling_time(rate: f64) -> f64 { std::f64::consts::LN_2 / rate.abs() }

/// The years to double (or halve) when interest is paid n times a year: ln 2 ÷ (n·|ln(1 + rate ÷ n)|).
/// n = 0 is every instant. Infinite when the balance never gets there (rate 0, or −100 % paid once).
#[wasm_bindgen]
pub fn doubling_time_paid(rate: f64, n: u32) -> f64 {
    if n == 0 { return doubling_time(rate); }
    let n = n as f64;
    let g = (1.0 + rate / n).ln().abs() * n;
    if g.is_finite() && g > 0.0 { std::f64::consts::LN_2 / g } else if g.is_infinite() { 0.0 } else { f64::INFINITY }
}

/// The rule of 70: years to double ≈ 70 ÷ (percent a year).
#[wasm_bindgen]
pub fn rule_of_70(percent: f64) -> f64 { 70.0 / percent.abs() }

/// The exponential e^(rate·x) against the power c·xᵖ: the x after which the exponential is ahead for good
/// (the last crossing of the two curves). 0 when they never cross for x > 0.
#[wasm_bindgen]
pub fn overtake(rate: f64, p: f64, c: f64) -> f64 {
    if !(rate > 0.0) || !(p > 0.0) || !(c > 0.0) { return 0.0; }
    // rate·x − p·ln x − ln c has its lowest point at x = p ÷ rate; if it is above 0 there, the curves never cross
    let g = |x: f64| rate * x - p * x.ln() - c.ln();
    let m = p / rate;
    if g(m) >= 0.0 { return 0.0; }
    let (mut lo, mut hi) = (m, m * 2.0);
    while g(hi) < 0.0 { hi *= 2.0; }
    for _ in 0..200 { let mid = 0.5 * (lo + hi); if g(mid) < 0.0 { lo = mid; } else { hi = mid; } }
    0.5 * (lo + hi)
}

/// The factor xᵖ grows by from x to x + 1: ((x + 1) ÷ x)ᵖ. It sinks towards 1 as x grows.
#[wasm_bindgen]
pub fn power_factor(p: f64, x: f64) -> f64 { ((x + 1.0) / x).powf(p) }

/// The x from which xᵖ's factor for one more step, ((x + 1) ÷ x)ᵖ, is smaller than the exponential's e^rate:
/// 1 ÷ (e^(rate ÷ p) − 1). From there on the exponential gains on the power at every step.
#[wasm_bindgen]
pub fn factor_turn(rate: f64, p: f64) -> f64 { 1.0 / (rate / p).exp_m1() }

/// The factor e^(rate·x) grows by from x to x + 1: e^rate, the same at every x.
#[wasm_bindgen]
pub fn exp_factor(rate: f64) -> f64 { rate.exp() }

/// log₁₀ of e^(rate·x) and of c·xᵖ, for drawing both on a scale of powers of ten: [exp, power].
#[wasm_bindgen]
pub fn race_logs(rate: f64, p: f64, c: f64, x: f64) -> Vec<f64> {
    let l10 = std::f64::consts::LN_10;
    vec![rate * x / l10, if x > 0.0 { (p * x.ln() + c.ln()) / l10 } else { f64::NEG_INFINITY }]
}

/// 1, 2, 4, 8, …: the amounts after 0 … `steps` doublings.
#[wasm_bindgen]
pub fn doublings(steps: u32) -> Vec<f64> {
    (0..=steps.min(60)).map(|k| 2f64.powi(k as i32)).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::f64::consts::{E, LN_2};
    fn close(a: f64, b: f64, tol: f64) -> bool { (a - b).abs() <= tol }

    #[test]
    fn bernoulli_table() {
        assert!(close(compound(1.0, 1, 1.0), 2.0, 1e-12));
        assert!(close(compound(1.0, 2, 1.0), 2.25, 1e-12));
        assert!(close(compound(1.0, 4, 1.0), 2.44140625, 1e-12));
        assert!(close(compound(1.0, 12, 1.0), 2.613035, 1e-6));
        assert!(close(compound(1.0, 52, 1.0), 2.692597, 1e-6));
        assert!(close(compound(1.0, 365, 1.0), 2.714567, 1e-6));
        assert!(close(compound(1.0, 8760, 1.0), 2.718127, 1e-6));
        assert!(close(compound(1.0, 0, 1.0), E, 1e-15));
    }

    #[test]
    fn more_payments_give_more_but_never_more_than_e() {
        let mut last = 0.0;
        for n in [1, 2, 3, 4, 6, 12, 52, 365, 8760, 525_600] {
            let v = compound(1.0, n, 1.0);
            assert!(v > last && v < E);
            last = v;
        }
        assert!(E - last < 1e-5);
    }

    #[test]
    fn staircase_matches_compound() {
        let b = balances(0.5, 12, 3.0);
        assert_eq!(b.len(), 37);
        assert!(close(*b.last().unwrap(), compound(0.5, 12, 3.0), 1e-9));
        assert!(close(balance_at(0.5, 12, 0.99 / 12.0), 1.0, 1e-12));
        assert!(close(balance_at(0.5, 12, 1.0 / 12.0), 1.0 + 0.5 / 12.0, 1e-12));
        assert!(close(balance_at(0.5, 12, 3.0), compound(0.5, 12, 3.0), 1e-9));
        assert!(close(balance_at(0.5, 0, 2.0), E, 1e-12));
        // each step adds rate ÷ n of what is there
        for w in b.windows(2) { assert!(close(w[1] - w[0], w[0] * 0.5 / 12.0, 1e-12)); }
        assert_eq!(balances(1.0, 8760, 10.0).len(), MAX_STEPS + 1);
    }

    #[test]
    fn slope_over_height_is_ln_a_everywhere() {
        for a in [1.5, 2.0, E, 3.0, 4.0] {
            for x in [-1.0, 0.0, 0.7, 2.0] {
                let s = secant_slope(a, x, 1e-7);
                assert!(close(s / power(a, x), slope_ratio(a), 1e-5));
                assert!(close(slope(a, x) / power(a, x), a.ln(), 1e-12));
                assert!(close(secant_slope(a, x, 0.5) / power(a, x), ratio_h(a, 0.5), 1e-12));
            }
        }
        assert!(close(slope_ratio(2.0), 0.693147, 1e-6));
        assert!(close(slope_ratio(3.0), 1.098612, 1e-6));
        assert!(close(slope_ratio(E), 1.0, 1e-15));
        assert!(close(ratio_h(E, 1e-9), 1.0, 1e-8));
        assert!(close(ratio_h(2.0, 1.0), 1.0, 1e-12));
    }

    #[test]
    fn doubling_and_the_rule_of_70() {
        assert!(close(doubling_time(1.0), LN_2, 1e-15));
        assert!(close(doubling_time(0.07), 9.9021, 1e-4));
        assert!(close(rule_of_70(7.0), 10.0, 1e-12));
        assert!(close(doubling_time_paid(0.07, 1), 10.2448, 1e-4));
        assert!(close(doubling_time_paid(1.0, 1), 1.0, 1e-12));
        assert!(close(doubling_time_paid(0.07, 0), doubling_time(0.07), 1e-15));
        // doubling: the balance really is 2 after that long, 4 after twice that long
        let t = doubling_time(0.3);
        assert!(close(compound(0.3, 0, t), 2.0, 1e-12));
        assert!(close(compound(0.3, 0, 2.0 * t), 4.0, 1e-12));
        // decay: the same length of time halves it
        assert!(close(compound(-0.3, 0, doubling_time(-0.3)), 0.5, 1e-12));
        assert!(close(compound(-0.5, 4, doubling_time_paid(-0.5, 4)), 0.5, 1e-12));
        assert!(doubling_time_paid(0.0, 4).is_infinite());
        assert_eq!(doubling_time_paid(-1.0, 1), 0.0);
        assert!(close(time_to_reach(1.0, 2.0), LN_2, 1e-15));
        assert!(close(time_to_reach(0.5, E), 2.0, 1e-12));
        // carbon-14: half-life 5,730 years means a rate of −ln 2 ÷ 5730 a year
        assert!(close(doubling_time(-LN_2 / 5730.0), 5730.0, 1e-6));
    }

    #[test]
    fn the_exponential_wins_in_the_end() {
        for (r, p, c) in [(1.0, 3.0, 1.0), (0.1, 2.0, 1.0), (0.07, 10.0, 1.0), (0.01, 5.0, 1.0), (1.0, 1.0, 1000.0), (0.07, 2.0, 1000.0)] {
            let x = overtake(r, p, c);
            assert!(x > 1.0);
            assert!(close(r * x, p * x.ln() + c.ln(), 1e-6 * x));
            assert!(compound(r, 0, x * 1.01) > c * (x * 1.01).powf(p));
            assert!(compound(r, 0, x * 0.99) < c * (x * 0.99).powf(p));
        }
        assert!(close(overtake(1.0, 3.0, 1.0), 4.5364, 1e-4));
        assert!(close(overtake(1.0, 1.0, 1000.0), 9.1180, 1e-4));
        assert_eq!(overtake(1.0, 1.0, 1.0), 0.0);   // eˣ is above x everywhere
        assert_eq!(overtake(-1.0, 2.0, 1.0), 0.0);
        assert!(close(exp_factor(0.1), 1.105171, 1e-6));
        assert!(close(power_factor(2.0, 1.0), 4.0, 1e-12));
        assert!(power_factor(2.0, 100.0) < exp_factor(0.1));
        for (r, p) in [(1.0, 1.0), (0.07, 2.0), (0.3, 10.0)] {
            assert!(close(power_factor(p, factor_turn(r, p)), exp_factor(r), 1e-9));
        }
        let l = race_logs(1.0, 3.0, 100.0, 10.0);
        assert!(close(l[0], 10.0 / 10f64.ln(), 1e-12) && close(l[1], 5.0, 1e-12));
    }

    #[test]
    fn doublings_double() {
        let d = doublings(10);
        assert_eq!(d.len(), 11);
        assert_eq!(d[10], 1024.0);
        assert_eq!(doublings(42)[42], 4_398_046_511_104.0);
    }
}
