//! The central limit theorem and the bell curve: add up many small random nudges and the totals pile up
//! into the same bell shape, whatever the nudges look like.
//!
//! The page's main picture is a Galton board: a ball bounces off `rows` pegs, going right with chance p at
//! each one, and lands in the bin numbered by how many times it went right (0 to rows).
//!
//! - `galton_pascal`: the number of paths to each bin (a row of Pascal's triangle).
//! - `galton_binomial`: the exact share of balls in each bin, paths × the chance of one path.
//! - `galton_paths` / `galton_drop`: balls dropped at random (repeatable for a seed): their bounces, or just the bins.
//! - `galton_add_nudges`: the chances for the total of k nudges of any shape (each value 0, 1, 2, … with a weight).
//! - `galton_dice`: in how many ways n dice make each total, n to 6n.
//! - `galton_stats`: the average and the spread (standard deviation) of a pile.
//! - `galton_bell`: points on the bell curve (the normal curve) with a given average and spread.
use wasm_bindgen::prelude::*;

const MAX_ROWS: u32 = 200;

fn unit(v: f64) -> f64 { if v.is_finite() { v.clamp(0.0, 1.0) } else { 0.5 } }

/// Row n of Pascal's triangle: in how many ways a ball can reach bin k = 0, 1, …, n (n choose k).
#[wasm_bindgen]
pub fn galton_pascal(n: u32) -> Vec<f64> {
    let n = n.min(MAX_ROWS);
    let mut row = vec![1.0];
    for _ in 0..n {
        let mut next = vec![1.0; row.len() + 1];
        for k in 1..row.len() { next[k] = row[k - 1] + row[k]; }
        row = next;
    }
    row
}

/// The share of balls that land in bin k = 0, …, n after n pegs, going right with chance p at each:
/// (n choose k) · p^k · (1 − p)^(n − k). Built peg by peg, so it stays exact for many rows.
#[wasm_bindgen]
pub fn galton_binomial(n: u32, p: f64) -> Vec<f64> {
    let p = unit(p);
    let mut d = vec![1.0];
    for _ in 0..n.min(MAX_ROWS) {
        let mut next = vec![0.0; d.len() + 1];
        for (k, &v) in d.iter().enumerate() { next[k] += v * (1.0 - p); next[k + 1] += v * p; }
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

/// count balls dropped through `rows` pegs: for each ball, one entry per peg, 1 for right and 0 for left
/// (count × rows entries, ball after ball). The same seed gives the same balls.
#[wasm_bindgen]
pub fn galton_paths(rows: u32, p: f64, count: u32, seed: u32) -> Vec<u8> {
    let (rows, p) = (rows.min(MAX_ROWS), unit(p));
    let mut r = Rng::new(seed);
    let mut out = Vec::with_capacity((rows * count.min(100_000)) as usize);
    for _ in 0..count.min(100_000) { for _ in 0..rows { out.push((r.next() < p) as u8); } }
    out
}

/// count balls dropped through `rows` pegs: how many land in each bin 0, …, rows.
#[wasm_bindgen]
pub fn galton_drop(rows: u32, p: f64, count: u32, seed: u32) -> Vec<f64> {
    let rows = rows.min(MAX_ROWS);
    let path = galton_paths(rows, p, count, seed);
    let mut bins = vec![0.0; rows as usize + 1];
    if rows == 0 { bins[0] = count.min(100_000) as f64; return bins; }
    for ball in path.chunks(rows as usize) { bins[ball.iter().map(|&b| b as usize).sum::<usize>()] += 1.0; }
    bins
}

/// The chances for the total of k nudges, each nudge taking the value i = 0, 1, 2, … with a chance
/// proportional to weights[i]. Adding one nudge = a copy of the pile shifted by each value, scaled by
/// its chance, all added up. Entry t is the chance the total is t.
#[wasm_bindgen]
pub fn galton_add_nudges(weights: Vec<f64>, k: u32) -> Vec<f64> {
    let w: Vec<f64> = weights.iter().map(|&v| if v.is_finite() && v > 0.0 { v } else { 0.0 }).collect();
    let total: f64 = w.iter().sum();
    if w.is_empty() || total <= 0.0 { return vec![1.0]; }
    let w: Vec<f64> = w.iter().map(|v| v / total).collect();
    let mut d = vec![1.0];
    for _ in 0..k.min(MAX_ROWS) {
        let mut next = vec![0.0; d.len() + w.len() - 1];
        for (t, &a) in d.iter().enumerate() { for (i, &b) in w.iter().enumerate() { next[t + i] += a * b; } }
        d = next;
    }
    d
}

/// In how many of the 6^n ways n dice can land each total n, n + 1, …, 6n comes up.
#[wasm_bindgen]
pub fn galton_dice(n: u32) -> Vec<f64> {
    let n = n.clamp(1, 12);
    let mut d = vec![1.0];
    for _ in 0..n {
        let mut next = vec![0.0; d.len() + 5];
        for (t, &a) in d.iter().enumerate() { for i in 0..6 { next[t + i] += a; } }
        d = next;
    }
    d
}

/// [number of balls, average bin, spread] of a pile with counts[k] balls in bin k. The spread is the
/// standard deviation: the square root of the average squared distance from the average.
#[wasm_bindgen]
pub fn galton_stats(counts: Vec<f64>) -> Vec<f64> {
    let n: f64 = counts.iter().filter(|v| v.is_finite()).sum();
    if n <= 0.0 { return vec![0.0, f64::NAN, f64::NAN]; }
    let mean = counts.iter().enumerate().map(|(k, &c)| k as f64 * c).sum::<f64>() / n;
    let var = counts.iter().enumerate().map(|(k, &c)| (k as f64 - mean).powi(2) * c).sum::<f64>() / n;
    vec![n, mean, var.sqrt()]
}

/// m points (x, height) on the bell curve with average `mean` and spread `sd`, x from lo to hi:
/// height = e^(−(x − mean)² ÷ (2·sd²)) ÷ (sd·√(2π)).
#[wasm_bindgen]
pub fn galton_bell(mean: f64, sd: f64, lo: f64, hi: f64, m: u32) -> Vec<f64> {
    let m = m.clamp(2, 4000);
    let mut out = Vec::with_capacity(2 * m as usize);
    for i in 0..m {
        let x = lo + (hi - lo) * i as f64 / (m - 1) as f64;
        out.push(x);
        out.push(if sd > 0.0 { (-(x - mean).powi(2) / (2.0 * sd * sd)).exp() / (sd * (2.0 * std::f64::consts::PI).sqrt()) } else { 0.0 });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }

    #[test]
    fn pascal_rows() {
        assert_eq!(galton_pascal(0), vec![1.0]);
        assert_eq!(galton_pascal(4), vec![1.0, 4.0, 6.0, 4.0, 1.0]);
        assert_eq!(galton_pascal(7), vec![1.0, 7.0, 21.0, 35.0, 35.0, 21.0, 7.0, 1.0]);
        // 16 rows: 2^16 paths, 12870 of them to the middle bin
        let r = galton_pascal(16);
        assert_eq!(r.iter().sum::<f64>(), 65536.0);
        assert_eq!(r[8], 12870.0);
    }

    #[test]
    fn binomial_is_paths_times_the_chance_of_one_path() {
        let b = galton_binomial(10, 0.5);
        let p = galton_pascal(10);
        for k in 0..=10 { assert!(close(b[k], p[k] / 1024.0, 1e-15)); }
        // a lean to the right: 3 rows at 0.7, chance of 2 rights is 3 × 0.49 × 0.3
        let b = galton_binomial(3, 0.7);
        assert!(close(b[2], 3.0 * 0.49 * 0.3, 1e-12));
        assert!(close(b.iter().sum::<f64>(), 1.0, 1e-12));
        let s = galton_stats(galton_binomial(16, 0.3));
        assert!(close(s[1], 16.0 * 0.3, 1e-9) && close(s[2], (16.0f64 * 0.3 * 0.7).sqrt(), 1e-9));
    }

    #[test]
    fn dropped_balls_follow_the_binomial() {
        let path = galton_paths(12, 0.5, 100, 7);
        assert_eq!(path.len(), 1200);
        assert!(path.iter().all(|&b| b <= 1));
        assert_eq!(path, galton_paths(12, 0.5, 100, 7));
        let bins = galton_drop(12, 0.5, 100, 7);
        assert_eq!(bins.iter().sum::<f64>(), 100.0);
        // same balls, counted two ways
        let mut by_hand = vec![0.0; 13];
        for ball in path.chunks(12) { by_hand[ball.iter().map(|&b| b as usize).sum::<usize>()] += 1.0; }
        assert_eq!(bins, by_hand);
        // 100 000 balls land within half a percentage point of the exact shares
        let bins = galton_drop(12, 0.3, 100_000, 2026);
        let exact = galton_binomial(12, 0.3);
        for k in 0..=12 { assert!(close(bins[k] / 1e5, exact[k], 0.005), "bin {k}"); }
    }

    #[test]
    fn dice_totals() {
        assert_eq!(galton_dice(1), vec![1.0; 6]);
        assert_eq!(galton_dice(2), vec![1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 5.0, 4.0, 3.0, 2.0, 1.0]);
        // three dice: 216 ways, 27 of them make 10 (index 7) and 27 make 11
        let d = galton_dice(3);
        assert_eq!(d.iter().sum::<f64>(), 216.0);
        assert_eq!((d[7], d[8]), (27.0, 27.0));
        assert_eq!(galton_dice(4).iter().cloned().fold(0.0, f64::max), 146.0);
    }

    #[test]
    fn adding_nudges() {
        // a coin worth 0 or 1, added 10 times, is the Galton board with 10 rows
        let c = galton_add_nudges(vec![1.0, 1.0], 10);
        let b = galton_binomial(10, 0.5);
        for k in 0..=10 { assert!(close(c[k], b[k], 1e-15)); }
        // two dice
        let d = galton_add_nudges(vec![1.0; 6], 2);
        assert!(close(d[5], 6.0 / 36.0, 1e-15));
        // the spreads add in squares: a lopsided nudge 0 or 4 (chance 1/5 of 4) has variance 16·0.2·0.8 = 2.56
        let s = galton_stats(galton_add_nudges(vec![4.0, 0.0, 0.0, 0.0, 1.0], 25));
        assert!(close(s[1], 25.0 * 0.8, 1e-9) && close(s[2], (25.0f64 * 2.56).sqrt(), 1e-9));
        assert_eq!(galton_add_nudges(vec![0.0, 0.0], 3), vec![1.0]);
    }

    #[test]
    fn bell_curve() {
        let pts = galton_bell(0.0, 1.0, -6.0, 6.0, 1201);
        assert!(close(pts[2 * 600 + 1], 1.0 / (2.0 * std::f64::consts::PI).sqrt(), 1e-12));
        // the area under it is 1 (trapezoids)
        let area: f64 = (0..1200).map(|i| (pts[2 * i + 1] + pts[2 * i + 3]) / 2.0 * 0.01).sum();
        assert!(close(area, 1.0, 1e-6));
        // 68 % of it lies within one spread of the middle
        let inner: f64 = (500..700).map(|i| (pts[2 * i + 1] + pts[2 * i + 3]) / 2.0 * 0.01).sum();
        assert!(close(inner, 0.6827, 1e-3));
    }
}
