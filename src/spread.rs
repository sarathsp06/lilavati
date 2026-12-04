//! Standard deviation: how far from the average a typical value lies.
//!
//! The page's picture is two archers whose arrows land at distances (in cm) left (−) and right (+) of the
//! bullseye. Each arrow's distance to the mean is squared into a real square; the average square's area is the
//! variance and its side is the standard deviation.
//!
//! - `spread_stats`: [count, mean, sum of the distances to the mean (always 0), mean absolute distance,
//!   variance, standard deviation, sample variance (÷ (n − 1)), sample standard deviation].
//! - `spread_devs`: each value's distance to the mean, with its sign.
//! - `spread_shoot`: arrows from a steady or a wild archer, on a half-centimetre grid, whose mean is exactly 0.
//! - `spread_within`: the share of a bell curve within k standard deviations of its middle (68–95–99.7).
//! - `spread_samples`: every sample of m values drawn (with replacement) from a list, and its variance divided
//!   by m and by m − 1: why the sample formula divides by n − 1.
use wasm_bindgen::prelude::*;

fn clean(xs: &[f64]) -> Vec<f64> { xs.iter().copied().filter(|v| v.is_finite()).collect() }

/// [n, mean, Σ(x − mean), mean |x − mean|, variance (÷ n), SD, sample variance (÷ (n − 1)), sample SD].
/// With no values every entry after n is NaN; with one value the sample ones are NaN.
#[wasm_bindgen]
pub fn spread_stats(xs: Vec<f64>) -> Vec<f64> {
    let xs = clean(&xs);
    let n = xs.len() as f64;
    if xs.is_empty() { return vec![0.0, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN]; }
    let mean = xs.iter().sum::<f64>() / n;
    let sum_dev: f64 = xs.iter().map(|x| x - mean).sum();
    let mad = xs.iter().map(|x| (x - mean).abs()).sum::<f64>() / n;
    let ss: f64 = xs.iter().map(|x| (x - mean).powi(2)).sum();
    let var = ss / n;
    let svar = if xs.len() > 1 { ss / (n - 1.0) } else { f64::NAN };
    vec![n, mean, sum_dev, mad, var, var.sqrt(), svar, svar.sqrt()]
}

/// Each value minus the mean: + to the right of the mean, − to the left.
#[wasm_bindgen]
pub fn spread_devs(xs: Vec<f64>) -> Vec<f64> {
    let xs = clean(&xs);
    if xs.is_empty() { return vec![]; }
    let mean = xs.iter().sum::<f64>() / xs.len() as f64;
    xs.iter().map(|x| x - mean).collect()
}

struct Rng(u32);
impl Rng {
    fn new(seed: u32) -> Self { Rng(seed.max(1)) }
    fn next(&mut self) -> f64 {
        let mut x = self.0;
        x ^= x << 13; x ^= x >> 17; x ^= x << 5;
        self.0 = x;
        (x as f64 + 0.5) / 4294967296.0
    }
    // a bell-curve number with average 0 and spread 1 (Box–Muller)
    fn normal(&mut self) -> f64 { (-2.0 * self.next().ln()).sqrt() * (2.0 * std::f64::consts::PI * self.next()).cos() }
}

/// n arrows (2 to 12) from an archer whose misses have a spread of about `sd` cm, each on the half-centimetre
/// grid and within ±`limit` cm, with the mean exactly 0: the last arrow is placed so the misses balance.
/// The same seed gives the same arrows.
#[wasm_bindgen]
pub fn spread_shoot(n: u32, sd: f64, limit: f64, seed: u32) -> Vec<f64> {
    let n = n.clamp(2, 12) as usize;
    let sd = if sd.is_finite() { sd.clamp(0.1, 50.0) } else { 1.0 };
    let limit = if limit.is_finite() { limit.clamp(1.0, 100.0) } else { 10.0 };
    let snap = |v: f64| (v * 2.0).round() / 2.0;
    let mut r = Rng::new(seed);
    for _ in 0..1000 {
        let mut xs: Vec<f64> = (0..n - 1).map(|_| snap(r.normal() * sd)).collect();
        if xs.iter().any(|v| v.abs() > limit) { continue; }
        let last = -xs.iter().sum::<f64>();
        if last.abs() > limit { continue; }
        xs.push(last);
        return xs;
    }
    vec![0.0; n]
}

// the error function, to 1.2e-7 (Numerical Recipes' erfc with a Chebyshev fit)
fn erf(x: f64) -> f64 {
    let z = x.abs();
    let t = 1.0 / (1.0 + 0.5 * z);
    let r = t * (-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806
        + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))).exp();
    if x >= 0.0 { 1.0 - r } else { r - 1.0 }
}

/// The share of a bell curve (a normal distribution) within k standard deviations either side of its middle.
#[wasm_bindgen]
pub fn spread_within(k: f64) -> f64 {
    if !k.is_finite() { return if k > 0.0 { 1.0 } else { 0.0 }; }
    erf(k.abs() / std::f64::consts::SQRT_2)
}

/// Every sample of m values (2 or 3) drawn one at a time, with replacement, from xs (n^m samples, at most 12
/// values): for each, [variance ÷ m, variance ÷ (m − 1)], one pair after another. The averages of the two
/// columns are the true variance × (m − 1)/m and exactly the true variance.
#[wasm_bindgen]
pub fn spread_samples(xs: Vec<f64>, m: u32) -> Vec<f64> {
    let xs = clean(&xs);
    let xs = &xs[..xs.len().min(12)];
    let m = m.clamp(2, 3) as usize;
    let n = xs.len();
    if n == 0 { return vec![]; }
    let mut out = Vec::with_capacity(2 * n.pow(m as u32));
    let mut idx = vec![0usize; m];
    loop {
        let s: Vec<f64> = idx.iter().map(|&i| xs[i]).collect();
        let mean = s.iter().sum::<f64>() / m as f64;
        let ss: f64 = s.iter().map(|x| (x - mean).powi(2)).sum();
        out.push(ss / m as f64);
        out.push(ss / (m - 1) as f64);
        // next sample, like counting in base n
        let mut j = m;
        loop {
            if j == 0 { return out; }
            j -= 1;
            idx[j] += 1;
            if idx[j] < n { break; }
            idx[j] = 0;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }

    #[test]
    fn the_textbook_eight() {
        // Wikipedia's example: 2, 4, 4, 4, 5, 5, 7, 9 has mean 5, variance 32/8 = 4, SD 2
        let s = spread_stats(vec![2.0, 4.0, 4.0, 4.0, 5.0, 5.0, 7.0, 9.0]);
        assert_eq!(s[0], 8.0);
        assert!(close(s[1], 5.0, 1e-12));
        assert!(close(s[2], 0.0, 1e-12));
        // distances 3, 1, 1, 1, 0, 0, 2, 4: 12 ÷ 8
        assert!(close(s[3], 1.5, 1e-12));
        assert!(close(s[4], 4.0, 1e-12) && close(s[5], 2.0, 1e-12));
        assert!(close(s[6], 32.0 / 7.0, 1e-12) && close(s[7], (32.0f64 / 7.0).sqrt(), 1e-12));
    }

    #[test]
    fn distances_to_the_mean_cancel() {
        let d = spread_devs(vec![1.0, 2.0, 6.0]);
        assert_eq!(d, vec![-2.0, -1.0, 3.0]);
        let s = spread_stats(vec![0.3, -7.1, 12.25, 4.0, 9.9]);
        assert!(close(s[2], 0.0, 1e-12));
        // the mean absolute distance is never more than the SD
        assert!(s[3] <= s[5]);
        // one value: no spread, and no sample spread
        let s = spread_stats(vec![4.0]);
        assert_eq!((s[4], s[5]), (0.0, 0.0));
        assert!(s[6].is_nan());
        assert!(spread_stats(vec![]).iter().skip(1).all(|v| v.is_nan()));
    }

    #[test]
    fn shifting_and_stretching() {
        // moving every value by the same amount leaves the SD alone; doubling them doubles it
        let a = spread_stats(vec![1.0, 3.0, 8.0]);
        let b = spread_stats(vec![11.0, 13.0, 18.0]);
        let c = spread_stats(vec![2.0, 6.0, 16.0]);
        assert!(close(a[5], b[5], 1e-12) && close(c[5], 2.0 * a[5], 1e-12));
    }

    #[test]
    fn arrows_balance_on_zero() {
        for seed in 1..50 {
            let xs = spread_shoot(6, 5.0, 10.0, seed);
            assert_eq!(xs.len(), 6);
            assert!(close(xs.iter().sum::<f64>(), 0.0, 1e-9), "seed {seed}");
            assert!(xs.iter().all(|v| v.abs() <= 10.0 && (v * 2.0).fract() == 0.0));
        }
        assert_eq!(spread_shoot(6, 2.0, 10.0, 7), spread_shoot(6, 2.0, 10.0, 7));
        // a steady archer is steadier than a wild one, on average over many rounds
        let avg = |sd: f64| (1..200).map(|s| spread_stats(spread_shoot(8, sd, 30.0, s))[5]).sum::<f64>() / 199.0;
        assert!(avg(1.5) < avg(6.0));
    }

    #[test]
    fn sixty_eight_ninety_five_ninety_nine_point_seven() {
        assert!(close(spread_within(1.0), 0.682689, 1e-6));
        assert!(close(spread_within(2.0), 0.954500, 1e-6));
        assert!(close(spread_within(3.0), 0.997300, 1e-6));
        assert!(close(spread_within(0.0), 0.0, 1e-6));
        assert!(close(spread_within(1.96), 0.95, 1e-4));
    }

    #[test]
    fn why_n_minus_one() {
        // from {1, 2, 3} (variance 2/3), all 9 samples of two
        let v = spread_samples(vec![1.0, 2.0, 3.0], 2);
        assert_eq!(v.len(), 18);
        let (a, b): (f64, f64) = v.chunks(2).fold((0.0, 0.0), |(a, b), p| (a + p[0], b + p[1]));
        assert!(close(a / 9.0, 1.0 / 3.0, 1e-12));   // ÷ n: half the true variance
        assert!(close(b / 9.0, 2.0 / 3.0, 1e-12));   // ÷ (n − 1): exactly right
        // Wikipedia's (0, 2): ÷ 2 gives 1, ÷ 1 gives 2
        let v = spread_samples(vec![0.0, 2.0], 2);
        assert_eq!(&v[2..4], &[1.0, 2.0]);
        // samples of three from the textbook eight: the ÷ (m − 1) average is the true variance 4
        let v = spread_samples(vec![2.0, 4.0, 4.0, 4.0, 5.0, 5.0, 7.0, 9.0], 3);
        assert_eq!(v.len(), 2 * 512);
        let (a, b): (f64, f64) = v.chunks(2).fold((0.0, 0.0), |(a, b), p| (a + p[0], b + p[1]));
        assert!(close(b / 512.0, 4.0, 1e-9) && close(a / 512.0, 4.0 * 2.0 / 3.0, 1e-9));
    }
}
