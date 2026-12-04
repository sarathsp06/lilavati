//! Hypothesis tests and p-values: is this coin cheating?
//!
//! Flip a coin n times and count the heads, k. Assume the coin is fair (the null hypothesis) and ask how often
//! a fair coin lands at least as far from half heads as k did. That share is the (two-sided) p-value.
//!
//! - `hyp_ways`: in how many of the 2^n flip sequences a fair coin gives k = 0, 1, …, n heads (Pascal's triangle).
//! - `hyp_shares`: the chance of each number of heads for a coin with heads chance q (the binomial distribution).
//! - `hyp_flips`: n flips of a coin with heads chance q, 1 for heads (repeatable for a seed).
//! - `hyp_p_value`: the share of a fair coin's results at least as far from n/2 as k.
//! - `hyp_cutoffs`: the heads counts that fall under a line such as 5 %, and how often a fair coin lands there.
//! - `hyp_power`: how often a coin with heads chance q gives a p-value under the line (the test's power).
//! - `hyp_power_curve`: the power for many heads chances at once.
//! - `hyp_many_tests`: the p-values of m coins tested one after another (the jelly beans).
//! - `hyp_any_alarm`: the chance at least one of m tests falls under the line when nothing is going on.
use wasm_bindgen::prelude::*;

const MAX_N: u32 = 1000;

fn unit(v: f64) -> f64 { if v.is_finite() { v.clamp(0.0, 1.0) } else { 0.5 } }

/// Row n of Pascal's triangle: in how many of the 2^n sequences of n fair flips there are k heads, k = 0, …, n.
/// Exact up to n = 52 or so; past that the counts are rounded like every f64 but keep their shape.
#[wasm_bindgen]
pub fn hyp_ways(n: u32) -> Vec<f64> {
    let n = n.min(MAX_N);
    let mut row = vec![1.0];
    for _ in 0..n {
        let mut next = vec![1.0; row.len() + 1];
        for k in 1..row.len() { next[k] = row[k - 1] + row[k]; }
        row = next;
    }
    row
}

/// The chance of k = 0, …, n heads in n flips of a coin that lands heads with chance q:
/// (n choose k) · q^k · (1 − q)^(n − k), built flip by flip so it stays accurate for large n.
#[wasm_bindgen]
pub fn hyp_shares(n: u32, q: f64) -> Vec<f64> {
    let q = unit(q);
    let mut d = vec![1.0];
    for _ in 0..n.min(MAX_N) {
        let mut next = vec![0.0; d.len() + 1];
        for (k, &v) in d.iter().enumerate() { next[k] += v * (1.0 - q); next[k + 1] += v * q; }
        d = next;
    }
    d
}

struct Rng(u32);
impl Rng {
    fn new(seed: u32) -> Self { Rng(seed.max(1)) }
    fn next(&mut self) -> f64 {
        let mut x = self.0;
        x ^= x << 13; x ^= x >> 17; x ^= x << 5;
        self.0 = x;
        x as f64 / 4294967296.0
    }
}

/// n flips of a coin with heads chance q: 1 for heads, 0 for tails. The same seed gives the same flips.
#[wasm_bindgen]
pub fn hyp_flips(n: u32, q: f64, seed: u32) -> Vec<u8> {
    let q = unit(q);
    let mut r = Rng::new(seed);
    // a few throwaway draws so nearby seeds don't start alike
    for _ in 0..4 { r.next(); }
    (0..n.min(MAX_N)).map(|_| (r.next() < q) as u8).collect()
}

/// Two-sided p-value of k heads in n flips: the chance that a fair coin lands at least as far from n/2 as k,
/// on either side. Distances are compared as |2j − n| in whole numbers, so ties are exact.
#[wasm_bindgen]
pub fn hyp_p_value(n: u32, k: u32) -> f64 {
    let n = n.min(MAX_N);
    let k = k.min(n);
    let d = (2 * k as i64 - n as i64).abs();
    hyp_shares(n, 0.5).iter().enumerate()
        .filter(|(j, _)| (2 * *j as i64 - n as i64).abs() >= d)
        .map(|(_, &v)| v).sum::<f64>().min(1.0)
}

/// [lo, hi, size]: with n flips, a result has a p-value at or under `line` exactly when its heads are ≤ lo or ≥ hi
/// (hi = n − lo). size is how often a fair coin lands there, at most `line` (less, because heads are whole
/// numbers). If no result is that rare, lo = −1, hi = n + 1 and size = 0.
#[wasm_bindgen]
pub fn hyp_cutoffs(n: u32, line: f64) -> Vec<f64> {
    let n = n.min(MAX_N);
    let line = unit(line);
    let fair = hyp_shares(n, 0.5);
    // the p-value of lo heads is the two tails 0..=lo and n−lo..=n added up (they overlap only at the middle)
    let (mut lo, mut size, mut tail) = (-1i64, 0.0, 0.0);
    for k in 0..=n / 2 {
        tail += fair[k as usize];
        let p = if 2 * k == n { 1.0 } else { (2.0 * tail).min(1.0) };
        if p <= line + 1e-12 { lo = k as i64; size = p; } else { break; }
    }
    if lo < 0 { return vec![-1.0, n as f64 + 1.0, 0.0]; }
    vec![lo as f64, (n as i64 - lo) as f64, size]
}

/// The power: the chance that n flips of a coin with heads chance q give a p-value at or under `line`.
/// For a fair coin (q = 0.5) this is the false-alarm rate, the size from `hyp_cutoffs`.
#[wasm_bindgen]
pub fn hyp_power(n: u32, q: f64, line: f64) -> f64 {
    let c = hyp_cutoffs(n, line);
    if c[0] < 0.0 { return 0.0; }
    let (lo, hi) = (c[0] as usize, c[1] as usize);
    hyp_shares(n, q).iter().enumerate().filter(|(k, _)| *k <= lo || *k >= hi).map(|(_, &v)| v).sum::<f64>().min(1.0)
}

/// m points (q, power) with the heads chance q running from `from` to `to`.
#[wasm_bindgen]
pub fn hyp_power_curve(n: u32, line: f64, from: f64, to: f64, m: u32) -> Vec<f64> {
    let m = m.clamp(2, 400);
    let c = hyp_cutoffs(n, line);
    let mut out = Vec::with_capacity(2 * m as usize);
    for i in 0..m {
        let q = from + (to - from) * i as f64 / (m - 1) as f64;
        out.push(q);
        out.push(if c[0] < 0.0 { 0.0 } else {
            let (lo, hi) = (c[0] as usize, c[1] as usize);
            hyp_shares(n, q).iter().enumerate().filter(|(k, _)| *k <= lo || *k >= hi).map(|(_, &v)| v).sum::<f64>().min(1.0)
        });
    }
    out
}

/// m coins with heads chance q, each flipped n times and tested: [heads, p-value] for each coin in turn.
#[wasm_bindgen]
pub fn hyp_many_tests(m: u32, n: u32, q: f64, seed: u32) -> Vec<f64> {
    let n = n.min(MAX_N);
    let mut out = Vec::new();
    for i in 0..m.min(1000) {
        let k = hyp_flips(n, q, seed.wrapping_mul(7919).wrapping_add(i * 104_729 + 1)).iter().map(|&b| b as u32).sum::<u32>();
        out.push(k as f64);
        out.push(hyp_p_value(n, k));
    }
    out
}

/// The chance that at least one of m independent tests lands under the line when nothing is going on,
/// each with false-alarm rate `size`: 1 − (1 − size)^m.
#[wasm_bindgen]
pub fn hyp_any_alarm(m: u32, size: f64) -> f64 { 1.0 - (1.0 - unit(size)).powi(m.min(100_000) as i32) }

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }

    #[test]
    fn counting_sequences() {
        assert_eq!(hyp_ways(4), vec![1.0, 4.0, 6.0, 4.0, 1.0]);
        assert_eq!(hyp_ways(10), vec![1.0, 10.0, 45.0, 120.0, 210.0, 252.0, 210.0, 120.0, 45.0, 10.0, 1.0]);
        assert_eq!(hyp_ways(10).iter().sum::<f64>(), 1024.0);
        // the lady tasting tea: 4 cups of 8 to pick, 70 ways
        assert_eq!(hyp_ways(8)[4], 70.0);
        let s = hyp_shares(10, 0.5);
        for k in 0..=10 { assert!(close(s[k], hyp_ways(10)[k] / 1024.0, 1e-15)); }
        // a biased coin: 3 flips at 0.6, chance of 2 heads is 3 × 0.36 × 0.4
        assert!(close(hyp_shares(3, 0.6)[2], 3.0 * 0.36 * 0.4, 1e-12));
        assert!(close(hyp_shares(500, 0.55).iter().sum::<f64>(), 1.0, 1e-9));
    }

    #[test]
    fn p_values() {
        // 8 heads in 10: sequences with 0, 1, 2, 8, 9 or 10 heads: 1 + 10 + 45 + 45 + 10 + 1 = 112 of 1024
        assert!(close(hyp_p_value(10, 8), 112.0 / 1024.0, 1e-15));
        assert_eq!(hyp_p_value(10, 2), hyp_p_value(10, 8));
        assert!(close(hyp_p_value(10, 10), 2.0 / 1024.0, 1e-15));
        assert!(close(hyp_p_value(10, 5), 1.0, 1e-12));
        assert!(close(hyp_p_value(11, 5), 1.0, 1e-12));   // 5 or 6 heads in 11 is as close to half as can be
        // textbook values for 100 flips: P(X ≥ 60) = 0.02844, P(X ≥ 61) = 0.01760
        assert!(close(hyp_p_value(100, 60), 0.056888, 1e-5));
        assert!(close(hyp_p_value(100, 61), 0.035200, 1e-5));
        // the most even result possible always has p = 1, even for many flips
        assert!(hyp_p_value(1000, 500) > 0.99);
    }

    #[test]
    fn cutoffs_and_size() {
        // 100 flips: 39 or fewer, or 61 or more, is under 5 %; a fair coin lands there 3.52 % of the time
        let c = hyp_cutoffs(100, 0.05);
        assert_eq!((c[0], c[1]), (39.0, 61.0));
        assert!(close(c[2], 0.035200, 1e-5));
        let c = hyp_cutoffs(20, 0.05);
        assert_eq!((c[0], c[1]), (5.0, 15.0));
        assert!(close(c[2], 0.041389, 1e-5));
        // 10 flips: only 0, 1, 9 or 10 heads are under 5 % (22 of 1024 sequences)
        let c = hyp_cutoffs(10, 0.05);
        assert_eq!((c[0], c[1]), (1.0, 9.0));
        assert!(close(c[2], 22.0 / 1024.0, 1e-15));
        // 4 flips can never reach 5 %: even 4 heads has p = 2/16
        assert_eq!(hyp_cutoffs(4, 0.05), vec![-1.0, 5.0, 0.0]);
        assert_eq!(hyp_power(4, 0.9, 0.05), 0.0);
    }

    #[test]
    fn power() {
        // a 60 % coin, 100 flips: caught when it shows 61 or more heads (or 39 or fewer), 46.2 % of the time
        assert!(close(hyp_power(100, 0.6, 0.05), 0.462093, 1e-5));
        assert!(close(hyp_power(20, 0.6, 0.05), 0.127210, 1e-5));
        // the power of a fair coin is the size
        assert!(close(hyp_power(100, 0.5, 0.05), hyp_cutoffs(100, 0.05)[2], 1e-12));
        // more flips, more power
        assert!(hyp_power(500, 0.55, 0.05) > hyp_power(100, 0.55, 0.05));
        let curve = hyp_power_curve(100, 0.05, 0.5, 0.8, 4);
        assert!(close(curve[0], 0.5, 1e-12) && close(curve[1], 0.035200, 1e-5));
        assert!(curve[7] > 0.999);
    }

    #[test]
    fn flips_and_many_tests() {
        let f = hyp_flips(200, 0.5, 9);
        assert_eq!(f.len(), 200);
        assert_eq!(f, hyp_flips(200, 0.5, 9));
        let heads: u32 = hyp_flips(1000, 0.7, 3).iter().map(|&b| b as u32).sum();
        assert!((650..=750).contains(&heads));
        let t = hyp_many_tests(20, 100, 0.5, 1);
        assert_eq!(t.len(), 40);
        for i in 0..20 { assert!(close(t[2 * i + 1], hyp_p_value(100, t[2 * i] as u32), 1e-15)); }
        // 1000 fair coins: false alarms close to the size, 3.52 %
        let t = hyp_many_tests(1000, 100, 0.5, 5);
        let alarms = (0..1000).filter(|i| t[2 * i + 1] <= 0.05).count();
        assert!((15..=60).contains(&alarms), "{alarms}");
        // 20 tests at 5 %: 64 % chance of at least one false alarm
        assert!(close(hyp_any_alarm(20, 0.05), 0.641514, 1e-6));
    }
}
