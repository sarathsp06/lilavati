//! Bayes' theorem: how a clue changes a chance. A test for an illness that some people have: how likely
//! is someone who tests positive to be ill?
//!
//! The page counts people (natural frequencies): out of n people a share `prior` is ill; the test is
//! positive for a share `sens` of the ill (sensitivity) and for a share `fpr` of the healthy (false alarms).
//! The chance of being ill after a positive result is the ill positives divided by all the positives:
//! P(ill | +) = sens·prior ÷ (sens·prior + fpr·(1 − prior)).
//!
//! - `bayes_posterior` / `bayes_negative`: the chance of being ill after a positive, healthy after a negative.
//! - `bayes_counts`: the four groups out of n people, in whole people.
//! - `bayes_after_tests`: the chance after 0, 1, 2, … positive tests in a row (each answer the next prior).
//! - `bayes_curve`: the chance after a positive against how common the illness is.
//! - `bayes_crowd`: n people in a shuffled order, each marked with their group, for the picture.
//! - `bayes_sweets`: the bags-of-sweets example: which kind of bag a lemon sweet came from.
use wasm_bindgen::prelude::*;

fn unit(v: f64) -> f64 { if v.is_finite() { v.clamp(0.0, 1.0) } else { 0.0 } }

/// The chance of being ill after a positive test: sens·prior ÷ (sens·prior + fpr·(1 − prior)).
/// When nobody can test positive the clue never happens; then it returns the prior.
#[wasm_bindgen]
pub fn bayes_posterior(prior: f64, sens: f64, fpr: f64) -> f64 {
    let (p, s, f) = (unit(prior), unit(sens), unit(fpr));
    let pos = s * p + f * (1.0 - p);
    if pos <= 0.0 { p } else { s * p / pos }
}

/// The chance of being healthy after a negative test: (1 − fpr)·(1 − prior) ÷ the share who test negative.
#[wasm_bindgen]
pub fn bayes_negative(prior: f64, sens: f64, fpr: f64) -> f64 {
    let (p, s, f) = (unit(prior), unit(sens), unit(fpr));
    let neg = (1.0 - s) * p + (1.0 - f) * (1.0 - p);
    if neg <= 0.0 { 1.0 - p } else { (1.0 - f) * (1.0 - p) / neg }
}

/// The groups out of n people, in whole people (as a doctor would say "about 9 of 10"):
/// [ill, ill and positive, ill but missed, healthy, healthy but positive (false alarms), healthy and negative].
#[wasm_bindgen]
pub fn bayes_counts(n: u32, prior: f64, sens: f64, fpr: f64) -> Vec<f64> {
    let n = n as f64;
    let ill = (n * unit(prior)).round();
    let healthy = n - ill;
    let tp = (ill * unit(sens)).round();
    let fp = (healthy * unit(fpr)).round();
    vec![ill, tp, ill - tp, healthy, fp, healthy - fp]
}

/// The chance of being ill after 0, 1, …, k positive tests in a row (the tests independent given the
/// illness): each answer becomes the prior for the next test.
#[wasm_bindgen]
pub fn bayes_after_tests(prior: f64, sens: f64, fpr: f64, k: u32) -> Vec<f64> {
    let mut p = unit(prior);
    let mut out = vec![p];
    for _ in 0..k.min(50) { p = bayes_posterior(p, sens, fpr); out.push(p); }
    out
}

/// m points (prior, chance after a positive) with the prior spaced evenly on a log scale from lo to hi.
#[wasm_bindgen]
pub fn bayes_curve(sens: f64, fpr: f64, lo: f64, hi: f64, m: u32) -> Vec<f64> {
    let (lo, hi, m) = (lo.max(1e-9).ln(), hi.max(1e-9).ln(), m.max(2));
    let mut out = Vec::with_capacity(2 * m as usize);
    for i in 0..m {
        let p = (lo + (hi - lo) * i as f64 / (m - 1) as f64).exp();
        out.push(p);
        out.push(bayes_posterior(p, sens, fpr));
    }
    out
}

/// n people in a shuffled order (the same order for the same seed): 0 healthy and negative, 1 healthy but
/// positive, 2 ill and positive, 3 ill but missed. Group sizes come from `bayes_counts`.
#[wasm_bindgen]
pub fn bayes_crowd(n: u32, prior: f64, sens: f64, fpr: f64, seed: u32) -> Vec<u8> {
    let c = bayes_counts(n, prior, sens, fpr);
    let mut v = Vec::with_capacity(n as usize);
    v.extend(std::iter::repeat(2u8).take(c[1] as usize));
    v.extend(std::iter::repeat(3u8).take(c[2] as usize));
    v.extend(std::iter::repeat(1u8).take(c[4] as usize));
    v.extend(std::iter::repeat(0u8).take(c[5] as usize));
    // Fisher–Yates with a small repeatable generator (xorshift32)
    let mut x = seed.max(1);
    for i in (1..v.len()).rev() {
        x ^= x << 13; x ^= x >> 17; x ^= x << 5;
        v.swap(i, (x as usize) % (i + 1));
    }
    v
}

/// Bags of sweets: a bags of kind A with ra lemon sweets each, b bags of kind B with rb lemons each, every
/// bag holding 4 sweets. Pick a bag at random and a sweet from it: it is a lemon. Returns
/// [lemons in A bags, lemons in B bags, chance the bag was an A].
#[wasm_bindgen]
pub fn bayes_sweets(a: u32, ra: u32, b: u32, rb: u32) -> Vec<f64> {
    let la = (a * ra.min(4)) as f64;
    let lb = (b * rb.min(4)) as f64;
    let t = la + lb;
    vec![la, lb, if t > 0.0 { la / t } else { f64::NAN }]
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }

    #[test]
    fn mammography_example() {
        // Gigerenzer's numbers: 1 % ill, 90 % caught, 9 % false alarms; 9 of about 98 positives are ill
        let c = bayes_counts(1000, 0.01, 0.9, 0.09);
        assert_eq!(c, vec![10.0, 9.0, 1.0, 990.0, 89.0, 901.0]);
        assert!(close(bayes_posterior(0.01, 0.9, 0.09), 0.009 / (0.009 + 0.0891), 1e-12));
        assert!(close(bayes_posterior(0.01, 0.9, 0.09), 0.0917, 1e-4));
        // a negative result: 901 of 902 negatives are healthy
        assert!(close(bayes_negative(0.01, 0.9, 0.09), 0.9009 / (0.001 + 0.9009), 1e-12));
        assert!(close(bayes_negative(0.01, 0.9, 0.09), 0.99889, 1e-5));
    }

    #[test]
    fn known_answers() {
        // a 99 % accurate test for something 1 in 100 people have: a positive means 50 %
        assert!(close(bayes_posterior(0.01, 0.99, 0.01), 0.5, 1e-12));
        // the drug-test example on Wikipedia: 0.3 % users, 99 % / 99 %: about 23 %
        assert!(close(bayes_posterior(0.003, 0.99, 0.01), 0.2295, 1e-4));
        // a test that is positive as often for the ill as for the healthy tells you nothing
        assert!(close(bayes_posterior(0.2, 0.5, 0.5), 0.2, 1e-12));
        // a test with no false alarms is certain; one nobody passes leaves the prior
        assert!(close(bayes_posterior(0.01, 0.9, 0.0), 1.0, 1e-12));
        assert!(close(bayes_posterior(0.3, 0.0, 0.0), 0.3, 1e-12));
    }

    #[test]
    fn tests_in_a_row_use_the_last_answer_as_the_prior() {
        let a = bayes_after_tests(0.01, 0.9, 0.09, 3);
        assert_eq!(a.len(), 4);
        assert!(close(a[1], bayes_posterior(0.01, 0.9, 0.09), 1e-12));
        // two positives: odds 1:99 times 10 times 10 = 100:99
        assert!(close(a[2], 100.0 / 199.0, 1e-12));
        assert!(close(a[3], 1000.0 / 1099.0, 1e-12));
    }

    #[test]
    fn curve_rises_with_how_common_it_is() {
        let c = bayes_curve(0.9, 0.09, 0.001, 0.5, 50);
        assert_eq!(c.len(), 100);
        assert!(close(c[0], 0.001, 1e-12) && close(c[98], 0.5, 1e-12));
        for i in 1..50 { assert!(c[2 * i] > c[2 * i - 2] && c[2 * i + 1] > c[2 * i - 1]); }
        assert!(close(c[99], 0.9 / 0.99, 1e-12));
    }

    #[test]
    fn crowd_has_every_group_in_full() {
        let v = bayes_crowd(1000, 0.01, 0.9, 0.09, 7);
        assert_eq!(v.len(), 1000);
        let count = |k: u8| v.iter().filter(|&&s| s == k).count();
        assert_eq!((count(2), count(3), count(1), count(0)), (9, 1, 89, 901));
        assert_eq!(v, bayes_crowd(1000, 0.01, 0.9, 0.09, 7));
        assert_ne!(v, bayes_crowd(1000, 0.01, 0.9, 0.09, 8));
    }

    #[test]
    fn sweets() {
        // one A bag with 3 lemons, four B bags with 1 lemon each: 3 of the 7 lemons are in the A bag
        let s = bayes_sweets(1, 3, 4, 1);
        assert_eq!((s[0], s[1]), (3.0, 4.0));
        assert!(close(s[2], 3.0 / 7.0, 1e-12));
        assert!(bayes_sweets(2, 0, 3, 0)[2].is_nan());
    }
}
