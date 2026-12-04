//! Correlation: how closely two measurements rise and fall together along a straight line.
//!
//! Every point (x, y) is measured from the averages x̄ and ȳ. Its product (x − x̄)·(y − ȳ) is the signed area
//! of the rectangle from the averages to the point: positive when the point agrees (above average in both, or
//! below in both), negative when it disagrees. The average of these areas is the covariance; divided by the
//! two spreads it becomes r, the correlation, always between −1 and 1.
//!
//! - `corr_stats`: averages, spreads, covariance, r and r² for a list of points.
//! - `corr_products`: each point's rectangle (x − x̄)·(y − ȳ).
//! - `corr_line`: the best straight line (least squares): slope r·s_y ÷ s_x through (x̄, ȳ).
//! - `corr_generate`: points whose correlation is exactly the r you ask for (repeatable for a seed).
//! - `corr_anscombe`: Anscombe's quartet (1973), four sets of 11 points with the same r.
//! - `corr_confounded`: days where temperature drives both ice cream sales and swimming accidents.
//!
//! Spreads here divide by n (the number of points); books that divide by n − 1 get the same r, because the
//! n − 1 cancels between the covariance and the spreads.
use wasm_bindgen::prelude::*;

const MAX_POINTS: usize = 10_000;

/// Points come in as one flat list x₀, y₀, x₁, y₁, …; anything not finite is dropped.
fn pairs(xy: &[f64]) -> Vec<(f64, f64)> {
    xy.chunks_exact(2).take(MAX_POINTS).filter(|p| p[0].is_finite() && p[1].is_finite()).map(|p| (p[0], p[1])).collect()
}

/// [n, x̄, ȳ, s_x, s_y, covariance, r, r², sum of positive products, sum of negative products] for points
/// given as x₀, y₀, x₁, y₁, …. With fewer than 2 points, or no spread in x or y, r is 0.
#[wasm_bindgen]
pub fn corr_stats(xy: &[f64]) -> Vec<f64> {
    let p = pairs(xy);
    let n = p.len() as f64;
    if p.is_empty() { return vec![0.0; 10]; }
    let mx = p.iter().map(|q| q.0).sum::<f64>() / n;
    let my = p.iter().map(|q| q.1).sum::<f64>() / n;
    let (mut sxx, mut syy, mut sxy, mut agree, mut disagree) = (0.0, 0.0, 0.0, 0.0, 0.0);
    for &(x, y) in &p {
        let (dx, dy) = (x - mx, y - my);
        sxx += dx * dx; syy += dy * dy;
        let a = dx * dy;
        sxy += a;
        if a >= 0.0 { agree += a } else { disagree += a }
    }
    let (sx, sy, cov) = ((sxx / n).sqrt(), (syy / n).sqrt(), sxy / n);
    let r = if sx > 1e-12 && sy > 1e-12 { (cov / (sx * sy)).clamp(-1.0, 1.0) } else { 0.0 };
    vec![n, mx, my, sx, sy, cov, r, r * r, agree, disagree]
}

/// The correlation r alone.
#[wasm_bindgen]
pub fn corr_r(xy: &[f64]) -> f64 { corr_stats(xy)[6] }

/// Each point's rectangle (x − x̄)·(y − ȳ), in the order the points came.
#[wasm_bindgen]
pub fn corr_products(xy: &[f64]) -> Vec<f64> {
    let s = corr_stats(xy);
    pairs(xy).iter().map(|&(x, y)| (x - s[1]) * (y - s[2])).collect()
}

/// The least-squares line: [slope, intercept, total squared misses from ȳ, squared misses left over from the
/// line]. The slope is r·s_y ÷ s_x and the line passes through (x̄, ȳ); the leftover is (1 − r²) × the total.
#[wasm_bindgen]
pub fn corr_line(xy: &[f64]) -> Vec<f64> {
    let s = corr_stats(xy);
    let (mx, my, sx, sy, r) = (s[1], s[2], s[3], s[4], s[6]);
    let slope = if sx > 1e-12 { r * sy / sx } else { 0.0 };
    let b = my - slope * mx;
    let (mut total, mut left) = (0.0, 0.0);
    for (x, y) in pairs(xy) { total += (y - my).powi(2); left += (y - (slope * x + b)).powi(2); }
    vec![slope, b, total, left]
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
    /// a bell-curve number (Box–Muller)
    fn normal(&mut self) -> f64 { (-2.0 * self.next().ln()).sqrt() * (std::f64::consts::TAU * self.next()).cos() }
}

/// Two lists of n numbers with average 0, spread 1 and correlation exactly 0 (the same seed gives the same lists).
fn basis(n: usize, seed: u32) -> (Vec<f64>, Vec<f64>) {
    let mut g = Rng::new(seed);
    let mut a: Vec<f64> = (0..n).map(|_| g.normal()).collect();
    let mut b: Vec<f64> = (0..n).map(|_| g.normal()).collect();
    let norm = |v: &mut Vec<f64>| {
        let m = v.iter().sum::<f64>() / n as f64;
        v.iter_mut().for_each(|x| *x -= m);
        let s = (v.iter().map(|x| x * x).sum::<f64>() / n as f64).sqrt().max(1e-12);
        v.iter_mut().for_each(|x| *x /= s);
    };
    norm(&mut a); norm(&mut b);
    // take out of b whatever part of it rises with a, so the two are uncorrelated
    let k = a.iter().zip(&b).map(|(x, y)| x * y).sum::<f64>() / n as f64;
    b.iter_mut().zip(&a).for_each(|(y, x)| *y -= k * x);
    norm(&mut b);
    (a, b)
}

/// n points (x₀, y₀, x₁, y₁, …) inside the square 0 to 10 whose correlation is exactly r. They are built as
/// x = 5 + k·a and y = 5 + k·(r·a + √(1 − r²)·b) from two uncorrelated lists a and b, so the same seed with a
/// slightly different r moves every point only slightly.
#[wasm_bindgen]
pub fn corr_generate(n: u32, r: f64, seed: u32) -> Vec<f64> {
    let n = (n as usize).clamp(3, 2000);
    let r = if r.is_finite() { r.clamp(-1.0, 1.0) } else { 0.0 };
    let (a, b) = basis(n, seed);
    // |r·a + √(1 − r²)·b| ≤ √(a² + b²) for every r, so one scale keeps every r inside the square
    let far = a.iter().zip(&b).map(|(x, y)| (x * x + y * y).sqrt()).fold(0.0, f64::max).max(1e-9);
    let k = (1.8f64).min(4.4 / far);
    let s = (1.0 - r * r).max(0.0).sqrt();
    a.iter().zip(&b).flat_map(|(&x, &y)| [5.0 + k * x, 5.0 + k * (r * x + s * y)]).collect()
}

/// Anscombe's quartet (F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician, 1973):
/// four sets of 11 points, flat as x₀, y₀, …, set after set (88 numbers). All four have x̄ = 9, ȳ ≈ 7.50
/// and r ≈ 0.816, but look nothing alike.
#[wasm_bindgen]
pub fn corr_anscombe() -> Vec<f64> {
    let x123 = [10.0, 8.0, 13.0, 9.0, 11.0, 14.0, 6.0, 4.0, 12.0, 7.0, 5.0];
    let x4 = [8.0, 8.0, 8.0, 8.0, 8.0, 8.0, 8.0, 19.0, 8.0, 8.0, 8.0];
    let y1 = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68];
    let y2 = [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74];
    let y3 = [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73];
    let y4 = [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89];
    let mut out = Vec::with_capacity(88);
    for (xs, ys) in [(&x123, &y1), (&x123, &y2), (&x123, &y3), (&x4, &y4)] {
        for i in 0..11 { out.push(xs[i]); out.push(ys[i]); }
    }
    out
}

/// n summer days: [temperature °C, ice creams sold, swimming accidents] for each day, flat. The temperature
/// drives both of the others (more people buy ice cream and more people swim when it is hot); ice cream and
/// accidents have no effect on each other, yet they come out strongly correlated.
#[wasm_bindgen]
pub fn corr_confounded(n: u32, seed: u32) -> Vec<f64> {
    let n = (n as usize).clamp(3, 2000);
    let mut g = Rng::new(seed);
    let mut out = Vec::with_capacity(3 * n);
    for _ in 0..n {
        let t = 14.0 + 20.0 * g.next();
        let ice = (20.0 + 6.0 * (t - 14.0) + 14.0 * g.normal()).max(0.0);
        let acc = (1.0 + 0.32 * (t - 14.0) + 1.1 * g.normal()).max(0.0);
        out.extend([t, ice, acc]);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, tol: f64) -> bool { (a - b).abs() <= tol }

    #[test]
    fn a_straight_rising_line_has_r_one_and_a_falling_one_minus_one() {
        let s = corr_stats(&[1.0, 2.0, 2.0, 4.0, 3.0, 6.0]);
        assert!(close(s[6], 1.0, 1e-12));
        assert!(close(corr_r(&[1.0, 6.0, 2.0, 4.0, 3.0, 2.0]), -1.0, 1e-12));
    }

    #[test]
    fn worked_by_hand() {
        // x 1..5, y 2 4 5 4 5: x̄ = 3, ȳ = 4; products 4, 0, 0, 0, 2 add to 6; Σdx² = 10, Σdy² = 6
        let xy = [1.0, 2.0, 2.0, 4.0, 3.0, 5.0, 4.0, 4.0, 5.0, 5.0];
        let s = corr_stats(&xy);
        assert_eq!(s[0], 5.0);
        assert!(close(s[1], 3.0, 1e-12) && close(s[2], 4.0, 1e-12));
        assert_eq!(corr_products(&xy), vec![4.0, 0.0, 0.0, 0.0, 2.0]);
        assert!(close(s[5], 6.0 / 5.0, 1e-12));               // covariance
        assert!(close(s[3], 2f64.sqrt(), 1e-12));            // √(10 / 5)
        assert!(close(s[4], 1.2f64.sqrt(), 1e-12));          // √(6 / 5)
        assert!(close(s[6], 6.0 / 60f64.sqrt(), 1e-12));      // 0.7746
        assert!(close(s[6], 0.7746, 1e-4));
        assert!(close(s[8], 6.0, 1e-12) && close(s[9], 0.0, 1e-12));
        // best line: slope 6 / 10 = 0.6, through (3, 4), so y = 0.6·x + 2.2; leftover = (1 − r²) × 6 = 2.4
        let l = corr_line(&xy);
        assert!(close(l[0], 0.6, 1e-12) && close(l[1], 2.2, 1e-12));
        assert!(close(l[2], 6.0, 1e-12) && close(l[3], 2.4, 1e-12));
    }

    #[test]
    fn a_perfect_u_shape_has_r_zero() {
        let xy: Vec<f64> = (-3..=3).flat_map(|x| [x as f64, (x * x) as f64]).collect();
        let s = corr_stats(&xy);
        assert!(close(s[6], 0.0, 1e-12));
        // the agreeing and disagreeing rectangles cancel exactly
        assert!(close(s[8] + s[9], 0.0, 1e-12) && s[8] > 0.0);
    }

    #[test]
    fn units_do_not_change_r() {
        let xy = [1.0, 2.0, 2.0, 4.0, 3.0, 5.0, 4.0, 4.0, 5.0, 5.0];
        let scaled: Vec<f64> = xy.chunks(2).flat_map(|p| [10.0 * p[0] + 3.0, 0.5 * p[1] - 7.0]).collect();
        let (a, b) = (corr_stats(&xy), corr_stats(&scaled));
        assert!(close(b[5], 5.0 * a[5], 1e-9));              // covariance changes with the units
        assert!(close(a[6], b[6], 1e-12));                     // r doesn't
    }

    #[test]
    fn anscombe_quartet_matches_the_published_numbers() {
        let q = corr_anscombe();
        assert_eq!(q.len(), 88);
        for set in q.chunks(22) {
            let s = corr_stats(set);
            assert!(close(s[1], 9.0, 1e-12));
            assert!(close(s[2], 7.50, 0.005), "mean y {}", s[2]);
            assert!(close(s[6], 0.816, 0.001), "r {}", s[6]);
            let l = corr_line(set);
            assert!(close(l[0], 0.500, 0.001) && close(l[1], 3.00, 0.01), "line {:?}", l);
        }
    }

    #[test]
    fn generated_points_have_exactly_the_asked_r_and_stay_in_the_square() {
        for &r in &[-1.0, -0.73, -0.2, 0.0, 0.35, 0.9, 1.0] {
            for seed in [1, 7, 2026] {
                let xy = corr_generate(25, r, seed);
                assert_eq!(xy.len(), 50);
                assert!(close(corr_r(&xy), r, 1e-9), "r {} seed {}", r, seed);
                assert!(xy.iter().all(|&v| (0.5..=9.5).contains(&v)));
                let s = corr_stats(&xy);
                assert!(close(s[1], 5.0, 1e-9) && close(s[2], 5.0, 1e-9));
            }
        }
        // the same seed gives the same points
        assert_eq!(corr_generate(20, 0.5, 3), corr_generate(20, 0.5, 3));
    }

    #[test]
    fn temperature_makes_ice_cream_and_accidents_correlate() {
        let d = corr_confounded(400, 5);
        let ice_acc: Vec<f64> = d.chunks(3).flat_map(|v| [v[1], v[2]]).collect();
        let t_ice: Vec<f64> = d.chunks(3).flat_map(|v| [v[0], v[1]]).collect();
        assert!(corr_r(&t_ice) > 0.9);
        assert!(corr_r(&ice_acc) > 0.6);
        // on days of nearly the same temperature the link is gone
        let band: Vec<f64> = d.chunks(3).filter(|v| v[0] >= 22.0 && v[0] < 25.0).flat_map(|v| [v[1], v[2]]).collect();
        assert!(band.len() >= 40);
        assert!(corr_r(&band).abs() < 0.3, "{}", corr_r(&band));
    }

    #[test]
    fn bad_input_is_harmless() {
        assert_eq!(corr_stats(&[]), vec![0.0; 10]);
        assert_eq!(corr_r(&[1.0, 1.0, 1.0, 1.0]), 0.0);
        // the pair with a NaN is dropped, the odd number at the end too: (1, 2) and (2, 4) are left, on a line
        assert_eq!(corr_r(&[1.0, 2.0, f64::NAN, 3.0, 2.0, 4.0, 3.0]), 1.0);
        assert_eq!(corr_generate(10, f64::NAN, 1).len(), 20);
    }
}
