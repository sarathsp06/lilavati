//! Regression to the mean: when a score is skill plus luck, the people with the best scores were mostly
//! skilled and lucky, and next time their luck is fresh, so on average they fall back toward the average.
//!
//! The page's main picture is a crowd of players. Each has a hidden skill; each season their score is
//! skill + luck, with fresh luck every season. `luck` is the share of the spread² of scores that comes
//! from luck (0 = all skill, 1 = all luck); the scores keep the same average and spread whatever it is.
//!
//! - `rtm_players`: the crowd, as three standard random numbers per player (skill, luck in season 1,
//!   luck in season 2), repeatable for a seed.
//! - `rtm_scores`: those numbers turned into skill, season 1 score and season 2 score for a luck share.
//! - `rtm_rank`: the players with the highest (or lowest) scores.
//! - `rtm_mean`, `rtm_corr`, `rtm_line`: the average, the correlation r, and the least-squares line.
//! - `rtm_expect`: the expected next score, average + r × (this score − average).
//! - `rtm_galton`: Galton's 1886 heights of 928 adult children, grouped by their mid-parent's height.
use wasm_bindgen::prelude::*;

const MAX_PLAYERS: u32 = 5000;

struct Rng(u32);
impl Rng {
    fn new(seed: u32) -> Self { Rng(seed.max(1)) }
    fn next(&mut self) -> f64 {
        let mut x = self.0;
        x ^= x << 13; x ^= x >> 17; x ^= x << 5;
        self.0 = x;
        (x as f64 + 0.5) / 4294967296.0
    }
    /// a standard normal number (average 0, spread 1), by the Box–Muller method
    fn normal(&mut self) -> f64 {
        let (u, v) = (self.next(), self.next());
        (-2.0 * u.ln()).sqrt() * (2.0 * std::f64::consts::PI * v).cos()
    }
}

/// `n` players, three standard normal numbers each: skill, luck in season 1, luck in season 2
/// (3 × n entries, player after player). The same seed gives the same crowd.
#[wasm_bindgen]
pub fn rtm_players(n: u32, seed: u32) -> Vec<f64> {
    let mut r = Rng::new(seed);
    for _ in 0..8 { r.next(); }
    (0..3 * n.min(MAX_PLAYERS)).map(|_| r.normal()).collect()
}

/// Skill and the two seasons' scores for each player (3 × n entries: skill, season 1, season 2), from the
/// numbers of `rtm_players`. Scores have average `mean` and spread `sd`; a share `luck` of the spread²
/// is luck, so skill has spread sd·√(1 − luck) and each season's luck sd·√luck.
#[wasm_bindgen]
pub fn rtm_scores(z: &[f64], luck: f64, mean: f64, sd: f64) -> Vec<f64> {
    let l = if luck.is_finite() { luck.clamp(0.0, 1.0) } else { 0.5 };
    let (ks, kl) = (sd * (1.0 - l).sqrt(), sd * l.sqrt());
    z.chunks_exact(3).flat_map(|p| {
        let skill = mean + ks * p[0];
        [skill, skill + kl * p[1], skill + kl * p[2]]
    }).collect()
}

/// The `k` players with the highest scores (or the lowest, if `highest` is false), best first.
#[wasm_bindgen]
pub fn rtm_rank(xs: &[f64], k: u32, highest: bool) -> Vec<u32> {
    let mut idx: Vec<u32> = (0..xs.len() as u32).collect();
    idx.sort_by(|&a, &b| {
        let (x, y) = (xs[a as usize], xs[b as usize]);
        let o = x.partial_cmp(&y).unwrap_or(std::cmp::Ordering::Equal);
        if highest { o.reverse() } else { o }
    });
    idx.truncate(k as usize);
    idx
}

/// The average of a list (0 for an empty one).
#[wasm_bindgen]
pub fn rtm_mean(xs: &[f64]) -> f64 {
    if xs.is_empty() { 0.0 } else { xs.iter().sum::<f64>() / xs.len() as f64 }
}

/// The correlation r between two lists: how closely they rise and fall together, from −1 to 1.
#[wasm_bindgen]
pub fn rtm_corr(xs: &[f64], ys: &[f64]) -> f64 {
    let n = xs.len().min(ys.len());
    if n < 2 { return 0.0; }
    let (mx, my) = (rtm_mean(&xs[..n]), rtm_mean(&ys[..n]));
    let (mut sxy, mut sxx, mut syy) = (0.0, 0.0, 0.0);
    for i in 0..n {
        let (a, b) = (xs[i] - mx, ys[i] - my);
        sxy += a * b; sxx += a * a; syy += b * b;
    }
    if sxx <= 0.0 || syy <= 0.0 { 0.0 } else { sxy / (sxx * syy).sqrt() }
}

/// The least-squares line through the points (xs, ys): [slope, intercept].
#[wasm_bindgen]
pub fn rtm_line(xs: &[f64], ys: &[f64]) -> Vec<f64> {
    let n = xs.len().min(ys.len());
    if n == 0 { return vec![0.0, 0.0]; }
    let (mx, my) = (rtm_mean(&xs[..n]), rtm_mean(&ys[..n]));
    let (mut sxy, mut sxx) = (0.0, 0.0);
    for i in 0..n { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx).powi(2); }
    let slope = if sxx > 0.0 { sxy / sxx } else { 0.0 };
    vec![slope, my - slope * mx]
}

/// The expected next score for someone who scored `x`: average + r × (x − average).
#[wasm_bindgen]
pub fn rtm_expect(mean: f64, r: f64, x: f64) -> f64 { mean + r * (x - mean) }

/// Galton's 1886 table: for each mid-parent height (inches; the average of the father and 1.08 × the
/// mother), [mid-parent height, number of adult children, total of their heights], from the 928 children
/// of 205 mid-parents (daughters' heights also × 1.08). 64 means "below 64.5" and 73 "above 72.5".
#[wasm_bindgen]
pub fn rtm_galton() -> Vec<f64> {
    vec![
        64.0, 14.0, 914.3, 64.5, 23.0, 1504.1, 65.5, 66.0, 4402.7, 66.5, 78.0, 5230.6,
        67.5, 211.0, 14261.2, 68.5, 219.0, 14896.3, 69.5, 183.0, 12573.1, 70.5, 68.0, 4732.6,
        71.5, 43.0, 3013.6, 72.5, 19.0, 1365.8, 73.0, 4.0, 291.8,
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }
    fn cols(s: &[f64]) -> (Vec<f64>, Vec<f64>, Vec<f64>) {
        (s.iter().step_by(3).copied().collect(), s.iter().skip(1).step_by(3).copied().collect(), s.iter().skip(2).step_by(3).copied().collect())
    }

    #[test]
    fn correlation_and_line_by_hand() {
        // (1, 2), (2, 4), (3, 5): averages 2 and 11/3; Σ(x−x̄)(y−ȳ) = 3, Σ(x−x̄)² = 2, Σ(y−ȳ)² = 14/3
        let (x, y) = ([1.0, 2.0, 3.0], [2.0, 4.0, 5.0]);
        assert!(close(rtm_corr(&x, &y), 3.0 / (2.0f64 * 14.0 / 3.0).sqrt(), 1e-12)); // 0.9820
        let l = rtm_line(&x, &y);
        assert!(close(l[0], 1.5, 1e-12) && close(l[1], 11.0 / 3.0 - 3.0, 1e-12));
        assert!(close(rtm_corr(&x, &[6.0, 4.0, 2.0]), -1.0, 1e-12));
        assert_eq!(rtm_corr(&x, &[5.0, 5.0, 5.0]), 0.0);
        assert!(close(rtm_mean(&[1.0, 2.0, 6.0]), 3.0, 1e-12));
    }

    #[test]
    fn expected_score_falls_back_by_r() {
        // average 50, r = 0.5: a 70 is expected to be followed by 60; a 30 by 40
        assert!(close(rtm_expect(50.0, 0.5, 70.0), 60.0, 1e-12));
        assert!(close(rtm_expect(50.0, 0.5, 30.0), 40.0, 1e-12));
        assert!(close(rtm_expect(50.0, 1.0, 70.0), 70.0, 1e-12));
        assert!(close(rtm_expect(50.0, 0.0, 70.0), 50.0, 1e-12));
    }

    #[test]
    fn normals_have_average_0_and_spread_1() {
        let z = rtm_players(5000, 7);
        assert_eq!(z.len(), 15000);
        let m = rtm_mean(&z); let v = z.iter().map(|a| (a - m).powi(2)).sum::<f64>() / z.len() as f64;
        assert!(close(m, 0.0, 0.03) && close(v, 1.0, 0.04));
        assert_eq!(z, rtm_players(5000, 7));
    }

    #[test]
    fn score_is_skill_plus_luck() {
        let z = rtm_players(3, 1);
        let s = rtm_scores(&z, 0.36, 50.0, 10.0);
        for i in 0..3 {
            assert!(close(s[3 * i], 50.0 + 8.0 * z[3 * i], 1e-9));            // skill spread 10·√0.64 = 8
            assert!(close(s[3 * i + 1] - s[3 * i], 6.0 * z[3 * i + 1], 1e-9)); // luck spread 10·√0.36 = 6
            assert!(close(s[3 * i + 2] - s[3 * i], 6.0 * z[3 * i + 2], 1e-9));
        }
        // no luck: both seasons are the skill; all luck: every skill is the average
        let s = rtm_scores(&z, 0.0, 50.0, 10.0);
        for i in 0..3 { assert_eq!(s[3 * i + 1], s[3 * i + 2]); }
        let s = rtm_scores(&z, 1.0, 50.0, 10.0);
        for i in 0..3 { assert_eq!(s[3 * i], 50.0); }
    }

    #[test]
    fn seasons_correlate_by_the_share_of_skill() {
        // r between seasons = skill spread² ÷ score spread² = 1 − luck
        let z = rtm_players(5000, 11);
        for luck in [0.2, 0.5, 0.8] {
            let (_, a, b) = cols(&rtm_scores(&z, luck, 50.0, 10.0));
            assert!(close(rtm_corr(&a, &b), 1.0 - luck, 0.03), "luck {luck}");
        }
    }

    #[test]
    fn the_top_ten_fall_back_and_the_bottom_ten_rise() {
        let z = rtm_players(100, 20261204);
        let (skill, a, b) = cols(&rtm_scores(&z, 0.5, 50.0, 10.0));
        let top = rtm_rank(&a, 10, true); let bot = rtm_rank(&a, 10, false);
        assert_eq!(top.len(), 10);
        for w in top.windows(2) { assert!(a[w[0] as usize] >= a[w[1] as usize]); }
        for w in bot.windows(2) { assert!(a[w[0] as usize] <= a[w[1] as usize]); }
        let avg = |v: &[f64], ix: &[u32]| ix.iter().map(|&i| v[i as usize]).sum::<f64>() / ix.len() as f64;
        let (t1, t2, ts) = (avg(&a, &top), avg(&b, &top), avg(&skill, &top));
        let (b1, b2) = (avg(&a, &bot), avg(&b, &bot));
        // the best of season 1 were lucky on top of their skill, and drop back; the worst rise
        assert!(t1 > ts && t2 < t1 && t2 > 50.0, "{t1} {ts} {t2}");
        assert!(b2 > b1 && b2 < 50.0, "{b1} {b2}");
    }

    #[test]
    fn galton_children_regress_two_thirds() {
        let g = rtm_galton();
        let rows: Vec<&[f64]> = g.chunks_exact(3).collect();
        assert_eq!(rows.iter().map(|r| r[1]).sum::<f64>(), 928.0);
        // the least-squares slope through the group averages, each group weighted by its children,
        // is the slope through all 928 points: about 0.646, Galton's "1 to 2/3"
        let (mut xs, mut ys) = (vec![], vec![]);
        for r in &rows { for _ in 0..r[1] as usize { xs.push(r[0]); ys.push(r[2] / r[1]); } }
        let l = rtm_line(&xs, &ys);
        assert!(close(l[0], 0.6463, 0.0005), "{}", l[0]);
        assert!(close(rtm_mean(&ys), 68.088, 0.001));
    }
}
