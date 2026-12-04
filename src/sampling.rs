//! Sampling and the margin of error: ask n people picked at random out of a population, and the share who say
//! "yes" in your sample wobbles around the true share by about √(p·(1 − p) ÷ n).
//!
//! The population is N people, `blue` of whom would answer yes (vote Blue). A poll asks n of them, all different,
//! every set of n equally likely (a simple random sample).
//!
//! - `sampling_pick`: n different people out of N (their numbers 0 … N − 1), for drawing who was asked.
//! - `sampling_counts`: how many said yes in each of many polls (each one exact: drawn person by person).
//! - `sampling_person_sd`: the spread of one person's answer, 1 or 0: √(p·(1 − p)).
//! - `sampling_se`: the spread of a poll's share, √(p·(1 − p) ÷ n), times the small correction √((N − n) ÷ (N − 1))
//!   for a population that is not much bigger than the sample.
//! - `sampling_z`: how many spreads either side of the middle hold a given share of a bell curve (1.96 for 95 %).
//! - `sampling_cover`: the share of polls whose interval p̂ ± z·√(p̂·(1 − p̂) ÷ n) catches the true share.
use wasm_bindgen::prelude::*;

const MAX_N: u32 = 10_000_000;

fn unit(v: f64) -> f64 { if v.is_finite() { v.clamp(0.0, 1.0) } else { 0.5 } }

struct Rng(u32);
impl Rng {
    // the seed is stirred first, so seeds 1, 2, 3, … still give unrelated numbers
    fn new(seed: u32) -> Self { let mut r = Rng((seed ^ 0x9e37_79b9).wrapping_mul(0x85eb_ca6b).max(1)); for _ in 0..4 { r.next(); } r }
    fn next(&mut self) -> f64 {
        let mut x = self.0;
        x ^= x << 13; x ^= x >> 17; x ^= x << 5;
        self.0 = x;
        x as f64 / 4294967296.0
    }
    // a whole number 0 … m − 1
    fn below(&mut self, m: u32) -> u32 { ((self.next() * m as f64) as u32).min(m.saturating_sub(1)) }
}

/// n different people picked at random out of a population of `pop` (numbered 0 … pop − 1), every set of n
/// equally likely (Floyd's method). The same seed gives the same people.
#[wasm_bindgen]
pub fn sampling_pick(pop: u32, n: u32, seed: u32) -> Vec<u32> {
    let n = n.min(pop).min(MAX_N);
    let mut r = Rng::new(seed);
    let mut seen = std::collections::HashSet::with_capacity(n as usize);
    let mut out = Vec::with_capacity(n as usize);
    for j in (pop - n)..pop {
        let t = r.below(j + 1);
        let v = if seen.contains(&t) { j } else { t };
        seen.insert(v);
        out.push(v);
    }
    out
}

/// `count` polls, each asking n different people out of `pop`, of whom `blue` say yes: how many said yes in each
/// poll. Person by person: the next one asked says yes with chance (yeses left) ÷ (people left).
#[wasm_bindgen]
pub fn sampling_counts(pop: f64, blue: f64, n: u32, count: u32, seed: u32) -> Vec<f64> {
    let pop = if pop.is_finite() { pop.max(0.0).floor() } else { 0.0 };
    let blue = if blue.is_finite() { blue.clamp(0.0, pop).floor() } else { 0.0 };
    let n = (n as f64).min(pop) as u32;
    let count = count.min(100_000).min((20_000_000 / n.max(1)).max(1));
    let mut r = Rng::new(seed);
    let mut out = Vec::with_capacity(count as usize);
    for _ in 0..count {
        let (mut left, mut yes, mut got) = (pop, blue, 0.0);
        for _ in 0..n {
            if r.next() * left < yes { yes -= 1.0; got += 1.0; }
            left -= 1.0;
        }
        out.push(got);
    }
    out
}

/// The spread (standard deviation) of one person's answer, counted 1 for yes and 0 for no, when a share p say yes.
#[wasm_bindgen]
pub fn sampling_person_sd(p: f64) -> f64 { let p = unit(p); (p * (1.0 - p)).sqrt() }

/// The spread of a poll's share (its standard error): √(p·(1 − p) ÷ n), times √((pop − n) ÷ (pop − 1)) for a
/// population of `pop` people (pass 0 or infinity for a population so big the correction is 1).
#[wasm_bindgen]
pub fn sampling_se(p: f64, n: f64, pop: f64) -> f64 {
    if !(n.is_finite() && n >= 1.0) { return f64::NAN; }
    let base = (unit(p) * (1.0 - unit(p)) / n).sqrt();
    if !pop.is_finite() || pop <= 1.0 { return base; }
    base * ((pop - n).max(0.0) / (pop - 1.0)).sqrt()
}

/// The correction for a small population, √((pop − n) ÷ (pop − 1)): how much smaller the spread is because the
/// same person can't be asked twice.
#[wasm_bindgen]
pub fn sampling_fpc(n: f64, pop: f64) -> f64 {
    if !pop.is_finite() || pop <= 1.0 { return 1.0; }
    ((pop - n).max(0.0) / (pop - 1.0)).sqrt()
}

/// The share of a bell curve within x spreads of its middle.
#[wasm_bindgen]
pub fn sampling_within(x: f64) -> f64 { erf(x.abs() / std::f64::consts::SQRT_2) }

// the error function, to about 1e-12 (series near 0, continued fraction further out)
fn erf(x: f64) -> f64 {
    if x < 0.0 { return -erf(-x); }
    if x < 2.5 {
        let (mut term, mut sum, x2) = (x, x, x * x);
        for k in 1..200 {
            term *= -x2 / k as f64;
            let add = term / (2 * k + 1) as f64;
            sum += add;
            if add.abs() < 1e-17 { break; }
        }
        return 2.0 / std::f64::consts::PI.sqrt() * sum;
    }
    // erfc by Lentz's continued fraction
    let mut f = x; let (mut c, mut d) = (x, 0.0);
    for k in 1..300 {
        let a = k as f64 / 2.0;
        d = x + a * d; d = 1.0 / d;
        c = x + a / c;
        let delta = c * d; f *= delta;
        if (delta - 1.0).abs() < 1e-16 { break; }
    }
    1.0 - (-x * x).exp() / (f * std::f64::consts::PI.sqrt())
}

/// How many spreads either side of the middle hold the share `level` of a bell curve: 1.96 for 0.95,
/// 2.576 for 0.99. Found by halving the gap until it is tiny.
#[wasm_bindgen]
pub fn sampling_z(level: f64) -> f64 {
    let level = if level.is_finite() { level.clamp(0.0, 0.999_999_999) } else { 0.95 };
    let (mut lo, mut hi) = (0.0, 10.0);
    for _ in 0..100 { let mid = (lo + hi) / 2.0; if sampling_within(mid) < level { lo = mid } else { hi = mid } }
    (lo + hi) / 2.0
}

/// Of the polls whose shares are in `shares` (each asked n people), the share whose interval
/// p̂ ± z·√(p̂·(1 − p̂) ÷ n) contains the true share p.
#[wasm_bindgen]
pub fn sampling_cover(shares: Vec<f64>, n: f64, p: f64, z: f64) -> f64 {
    let good: Vec<f64> = shares.into_iter().filter(|v| v.is_finite()).collect();
    if good.is_empty() || !(n >= 1.0) { return f64::NAN; }
    let hit = good.iter().filter(|&&s| { let m = z * (s * (1.0 - s) / n).sqrt(); (s - p).abs() <= m }).count();
    hit as f64 / good.len() as f64
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }

    #[test]
    fn pick_gives_different_people_in_range() {
        let v = sampling_pick(1000, 1000, 7);
        let mut s = v.clone(); s.sort(); s.dedup();
        assert_eq!(s.len(), 1000);
        assert_eq!(*s.last().unwrap(), 999);
        let w = sampling_pick(330_000_000, 4000, 3);
        assert!(w.iter().all(|&x| x < 330_000_000));
        let mut t = w.clone(); t.sort(); t.dedup();
        assert_eq!(t.len(), 4000);
        assert_eq!(sampling_pick(10, 50, 1).len(), 10);
        // every person equally likely: out of 10, picking 3, each is picked about 30 % of the time
        let mut hits = [0u32; 10];
        for s in 1..20_001 { for x in sampling_pick(10, 3, s) { hits[x as usize] += 1; } }
        for h in hits { assert!(close(h as f64 / 20_000.0, 0.3, 0.015), "{h}"); }
    }

    #[test]
    fn counts_average_n_times_p_and_spread_like_the_formula() {
        // 1 million people, 52 % blue, polls of 1000: average 520, spread √(1000 × 0.52 × 0.48) ≈ 15.8
        let c = sampling_counts(1e6, 520_000.0, 1000, 20_000, 11);
        let m = c.iter().sum::<f64>() / c.len() as f64;
        let sd = (c.iter().map(|v| (v - m).powi(2)).sum::<f64>() / c.len() as f64).sqrt();
        assert!(close(m, 520.0, 0.5), "{m}");
        assert!(close(sd, 15.80, 0.35), "{sd}");
        // asking everyone gives the exact count every time
        assert!(sampling_counts(1000.0, 300.0, 1000, 5, 2).iter().all(|&v| v == 300.0));
        // a small population: 2000 people, ask 1000: the spread shrinks by √(1000 / 1999) ≈ 0.707
        let c = sampling_counts(2000.0, 1000.0, 1000, 20_000, 5);
        let m = c.iter().sum::<f64>() / c.len() as f64;
        let sd = (c.iter().map(|v| (v - m).powi(2)).sum::<f64>() / c.len() as f64).sqrt();
        assert!(close(sd, 15.811 * 0.7073, 0.3), "{sd}");
    }

    #[test]
    fn standard_errors() {
        assert!(close(sampling_person_sd(0.5), 0.5, 1e-12));
        assert!(close(sampling_person_sd(0.52), 0.499_600, 1e-6));
        // p = 0.5, n = 1000: √(0.25 / 1000) = 0.0158114; the 95 % margin 1.96 × that = 3.1 points
        assert!(close(sampling_se(0.5, 1000.0, f64::INFINITY), 0.015_811_4, 1e-7));
        assert!(close(1.96 * sampling_se(0.5, 1000.0, 0.0), 0.030_99, 1e-4));
        // four times the people, half the spread
        assert!(close(sampling_se(0.3, 4000.0, 0.0) * 2.0, sampling_se(0.3, 1000.0, 0.0), 1e-12));
        // a town of 10 000: √(9000 / 9999) = 0.948 73; a country of 330 million: 0.999 998 5
        assert!(close(sampling_fpc(1000.0, 10_000.0), 0.948_731, 1e-6));
        assert!(close(sampling_fpc(1000.0, 330e6), 0.999_998_5, 1e-7));
        assert!(close(sampling_se(0.5, 1000.0, 10_000.0), 0.015_000_8, 1e-6));
    }

    #[test]
    fn bell_curve_shares_and_z() {
        assert!(close(sampling_within(1.0), 0.682_689_49, 1e-8));
        assert!(close(sampling_within(1.96), 0.950_004_2, 1e-6));
        assert!(close(sampling_within(3.0), 0.997_300_2, 1e-6));
        assert!(close(sampling_z(0.95), 1.959_964, 1e-5));
        assert!(close(sampling_z(0.99), 2.575_829, 1e-5));
        assert!(close(sampling_z(0.6826895), 1.0, 1e-5));
    }

    #[test]
    fn about_95_in_100_intervals_catch_the_truth() {
        let c = sampling_counts(1e6, 520_000.0, 1000, 20_000, 99);
        let shares: Vec<f64> = c.iter().map(|v| v / 1000.0).collect();
        let cov = sampling_cover(shares, 1000.0, 0.52, 1.96);
        assert!(close(cov, 0.95, 0.006), "{cov}");
        assert_eq!(sampling_cover(vec![0.5], 100.0, 0.5, 1.96), 1.0);
        assert_eq!(sampling_cover(vec![0.7], 100.0, 0.5, 1.96), 0.0);
    }
}
