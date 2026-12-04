//! Simpson's paradox: one treatment does better in every group of patients, yet worse when the groups are
//! added together, because the two treatments got very different mixes of easy and hard cases.
//!
//! The page compares treatment A and treatment B on two groups, small stones (easy) and large stones (hard).
//! Cells are always in the order A small, A large, B small, B large.
//!
//! - `simpson_table`: successes, rates, totals, the share of hard cases and whether the order flips.
//! - `simpson_mix`: the overall rate a treatment would have with a given share of hard cases.
//! - `simpson_split`: the overall gap A − B taken apart: A's edge in each group, and the cost of its mix.
//! - `simpson_pool`: any number of groups added up (the six Berkeley departments).
//! - `simpson_scatter` / `simpson_fit`: points in two groups, and the straight line through some points.
use wasm_bindgen::prelude::*;

fn count(v: f64) -> f64 { if v.is_finite() { v.round().clamp(0.0, 1e7) } else { 0.0 } }
fn unit(v: f64) -> f64 { if v.is_finite() { v.clamp(0.0, 1.0) } else { 0.0 } }
fn ratio(a: f64, b: f64) -> f64 { if b > 0.0 { a / b } else { f64::NAN } }

/// The two-by-two comparison. `n`: patients in each cell, `rate`: the share of them who were cured (0 to 1),
/// both in the order A small, A large, B small, B large. Returns 17 numbers:
/// 0–3 cured in each cell (patients × rate, rounded to whole people), 4–7 each cell's rate (cured ÷ patients),
/// 8 A's patients, 9 B's patients, 10 A cured, 11 B cured, 12 A's overall rate, 13 B's overall rate,
/// 14 A's share of hard (large-stone) cases, 15 B's share, 16 the flip: 1 when one treatment is ahead in both
/// groups and the other is ahead overall, else 0. A cell with no patients has rate NaN.
#[wasm_bindgen]
pub fn simpson_table(n: Vec<f64>, rate: Vec<f64>) -> Vec<f64> {
    let n: Vec<f64> = (0..4).map(|i| count(n.get(i).copied().unwrap_or(0.0))).collect();
    let s: Vec<f64> = (0..4).map(|i| (n[i] * unit(rate.get(i).copied().unwrap_or(0.0))).round()).collect();
    let r: Vec<f64> = (0..4).map(|i| ratio(s[i], n[i])).collect();
    let (na, nb) = (n[0] + n[1], n[2] + n[3]);
    let (sa, sb) = (s[0] + s[1], s[2] + s[3]);
    let (ra, rb) = (ratio(sa, na), ratio(sb, nb));
    let ahead = |x: f64, y: f64| if !(x.is_finite() && y.is_finite()) || x == y { 0.0 } else if x > y { 1.0 } else { -1.0 };
    let (g1, g2, all) = (ahead(r[0], r[2]), ahead(r[1], r[3]), ahead(ra, rb));
    let flip = if g1 != 0.0 && g1 == g2 && all == -g1 { 1.0 } else { 0.0 };
    let mut out = s.clone();
    out.extend(&r);
    out.extend([na, nb, sa, sb, ra, rb, ratio(n[1], na), ratio(n[3], nb), flip]);
    out
}

/// The overall rate with a share w of hard cases: (1 − w) · small-stone rate + w · large-stone rate.
#[wasm_bindgen]
pub fn simpson_mix(r_small: f64, r_large: f64, w: f64) -> f64 {
    let w = unit(w);
    (1.0 - w) * r_small + w * r_large
}

/// The overall gap, A's rate − B's rate, as three parts that add up to it exactly (from `simpson_table`'s
/// output): [A's edge with small stones × A's share of small, A's edge with large stones × A's share of large,
/// (A's share of hard cases − B's) × (B's large-stone rate − B's small-stone rate), the gap itself].
/// The first two are how much better A is inside the groups; the third is what its harder mix costs it.
#[wasm_bindgen]
pub fn simpson_split(t: Vec<f64>) -> Vec<f64> {
    if t.len() < 16 { return vec![f64::NAN; 4]; }
    let (a_s, a_l, b_s, b_l, wa, wb) = (t[4], t[5], t[6], t[7], t[14], t[15]);
    vec![(1.0 - wa) * (a_s - b_s), wa * (a_l - b_l), (wa - wb) * (b_l - b_s), t[12] - t[13]]
}

/// Groups added up: `n` people in each group, `s` of them successes. Returns [all people, all successes, rate].
#[wasm_bindgen]
pub fn simpson_pool(n: Vec<f64>, s: Vec<f64>) -> Vec<f64> {
    let tn: f64 = n.iter().map(|&v| count(v)).sum();
    let ts: f64 = s.iter().map(|&v| count(v)).sum();
    vec![tn, ts, ratio(ts, tn)]
}

struct Rng(u32);
impl Rng {
    fn next(&mut self) -> f64 {
        let mut x = self.0;
        x ^= x << 13; x ^= x >> 17; x ^= x << 5;
        self.0 = x;
        x as f64 / 4294967296.0
    }
}

/// Points in two groups for the scatter picture: hours of practice a week (x) and a test score (y) for
/// students on an easy course (group 0) and a hard one (group 1). In both groups every extra hour adds 3 points;
/// the hard course takes gap × 6 more hours and its students score gap × 40 points lower on average. `per` points per group, the same
/// for the same seed. Returns x, y, group for each point, easy course first.
#[wasm_bindgen]
pub fn simpson_scatter(gap: f64, per: u32, seed: u32) -> Vec<f64> {
    let gap = unit(gap);
    let per = per.min(500);
    let mut rng = Rng(seed.max(1));
    let mut out = Vec::with_capacity(per as usize * 6);
    for g in 0..2 {
        for i in 0..per {
            // evenly spread hours with a little jitter, so every picture shows the whole range
            let u = (i as f64 + 0.15 + 0.7 * rng.next()) / per as f64;
            let x = 2.0 + 6.0 * u + if g == 1 { 6.0 * gap } else { 0.0 };
            let noise = (rng.next() + rng.next() + rng.next() - 1.5) * 8.0;
            // 58 · gap lower at the same hours; with the 6 · gap more hours (3 points each) that is 40 · gap lower on average
            let y = 50.0 + 3.0 * x - if g == 1 { 58.0 * gap } else { 0.0 } + noise;
            out.extend([x, y, g as f64]);
        }
    }
    out
}

/// The least-squares line through points (x, y): [slope, intercept, correlation r]. NaN when the x's are all equal.
#[wasm_bindgen]
pub fn simpson_fit(xs: Vec<f64>, ys: Vec<f64>) -> Vec<f64> {
    let m = xs.len().min(ys.len());
    if m < 2 { return vec![f64::NAN; 3]; }
    let (mx, my) = (xs[..m].iter().sum::<f64>() / m as f64, ys[..m].iter().sum::<f64>() / m as f64);
    let (mut sxx, mut syy, mut sxy) = (0.0, 0.0, 0.0);
    for i in 0..m {
        let (dx, dy) = (xs[i] - mx, ys[i] - my);
        sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    }
    if sxx == 0.0 { return vec![f64::NAN; 3]; }
    let slope = sxy / sxx;
    vec![slope, my - slope * mx, if syy > 0.0 { sxy / (sxx * syy).sqrt() } else { f64::NAN }]
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }

    // Charig et al. 1986, as tabulated by Julious & Mullee (BMJ 1994): open surgery (A) 81/87 small, 192/263
    // large, 273/350 in all; PCNL (B) 234/270 small, 55/80 large, 289/350 in all.
    fn kidney() -> Vec<f64> { simpson_table(vec![87.0, 263.0, 270.0, 80.0], vec![0.931, 0.730, 0.867, 0.688]) }

    #[test]
    fn kidney_stones_flip() {
        let t = kidney();
        assert_eq!(&t[0..4], &[81.0, 192.0, 234.0, 55.0]);
        assert_eq!(&t[8..12], &[350.0, 350.0, 273.0, 289.0]);
        assert!(close(t[12], 0.78, 1e-12));
        assert!(close(t[13], 289.0 / 350.0, 1e-12) && close(t[13], 0.8257, 1e-4));
        assert!(t[4] > t[6] && t[5] > t[7] && t[12] < t[13]);
        assert!(close(t[14], 263.0 / 350.0, 1e-12) && close(t[15], 80.0 / 350.0, 1e-12));
        assert_eq!(t[16], 1.0);
    }

    #[test]
    fn even_mix_no_flip() {
        // the same patients for both: the group winner wins overall
        let t = simpson_table(vec![100.0, 100.0, 100.0, 100.0], vec![0.9, 0.7, 0.8, 0.6]);
        assert!(close(t[12], 0.8, 1e-12) && close(t[13], 0.7, 1e-12));
        assert_eq!(t[16], 0.0);
        // empty cells give NaN rates and no flip
        let e = simpson_table(vec![0.0, 10.0, 10.0, 0.0], vec![0.5, 0.5, 0.5, 0.5]);
        assert!(e[4].is_nan() && e[7].is_nan() && e[16] == 0.0);
    }

    #[test]
    fn mix_and_split() {
        assert!(close(simpson_mix(0.9, 0.7, 0.25), 0.85, 1e-12));
        let t = kidney();
        // A's overall rate is its group rates mixed with its own share of hard cases
        assert!(close(simpson_mix(t[4], t[5], t[14]), t[12], 1e-12));
        assert!(close(simpson_mix(t[6], t[7], t[15]), t[13], 1e-12));
        let s = simpson_split(t.clone());
        assert!(close(s[0] + s[1] + s[2], s[3], 1e-12));
        assert!(close(s[3], 273.0 / 350.0 - 289.0 / 350.0, 1e-12));
        // by hand: 87/350 × (81/87 − 234/270) = 0.01600, 263/350 × (192/263 − 55/80) = 0.03196,
        // (263 − 80)/350 × (55/80 − 234/270) = −0.09367
        assert!(close(s[0], 0.01600, 1e-4) && close(s[1], 0.03196, 1e-4) && close(s[2], -0.09367, 1e-4));
        assert!(s[0] > 0.0 && s[1] > 0.0 && s[2] < 0.0);
    }

    #[test]
    fn berkeley_pooled() {
        // the six largest departments, fall 1973 (Bickel, Hammel & O'Connell 1975; R's UCBAdmissions)
        let men = simpson_pool(vec![825.0, 560.0, 325.0, 417.0, 191.0, 373.0], vec![512.0, 353.0, 120.0, 138.0, 53.0, 22.0]);
        let women = simpson_pool(vec![108.0, 25.0, 593.0, 375.0, 393.0, 341.0], vec![89.0, 17.0, 202.0, 131.0, 94.0, 24.0]);
        assert_eq!(&men[0..2], &[2691.0, 1198.0]);
        assert_eq!(&women[0..2], &[1835.0, 557.0]);
        assert!(close(men[2], 0.4452, 1e-4) && close(women[2], 0.3035, 1e-4));
    }

    #[test]
    fn fit_known_line() {
        let f = simpson_fit(vec![1.0, 2.0, 3.0, 4.0], vec![3.0, 5.0, 7.0, 9.0]);
        assert!(close(f[0], 2.0, 1e-12) && close(f[1], 1.0, 1e-12) && close(f[2], 1.0, 1e-12));
        // (0,0) (1,1) (2,0): slope 0, through 1/3
        let g = simpson_fit(vec![0.0, 1.0, 2.0], vec![0.0, 1.0, 0.0]);
        assert!(close(g[0], 0.0, 1e-12) && close(g[1], 1.0 / 3.0, 1e-12));
        assert!(simpson_fit(vec![1.0, 1.0], vec![0.0, 2.0])[0].is_nan());
    }

    #[test]
    fn scatter_slopes() {
        let split = |gap: f64| {
            let p = simpson_scatter(gap, 60, 9);
            let (mut xs, mut ys) = ([vec![], vec![]], [vec![], vec![]]);
            for c in p.chunks(3) { let g = c[2] as usize; xs[g].push(c[0]); ys[g].push(c[1]); }
            let all = simpson_fit([xs[0].clone(), xs[1].clone()].concat(), [ys[0].clone(), ys[1].clone()].concat());
            (simpson_fit(xs[0].clone(), ys[0].clone())[0], simpson_fit(xs[1].clone(), ys[1].clone())[0], all[0])
        };
        assert_eq!(simpson_scatter(0.5, 60, 9), simpson_scatter(0.5, 60, 9));
        assert_eq!(simpson_scatter(0.5, 60, 9).len(), 360);
        let (e, h, all) = split(0.0);
        assert!(close(e, 3.0, 0.6) && close(h, 3.0, 0.6) && all > 2.0);
        let (e, h, all) = split(1.0);
        assert!(e > 2.0 && h > 2.0 && all < -2.0, "{e} {h} {all}");
    }
}
