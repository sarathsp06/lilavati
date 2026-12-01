//! Least squares: the line (or curve) whose misses, squared and added up, are as small as possible.
//!
//! Points (xᵢ, yᵢ) are fitted by y = c₀ + c₁·x (degree 1) or y = c₀ + c₁·x + c₂·x·x (degree 2). Written as
//! A·c ≈ y, where row i of A is [1, xᵢ] or [1, xᵢ, xᵢ·xᵢ], the best c solves the normal equations
//! AᵀA·c = Aᵀy. Here c = A⁺·y with the pseudoinverse A⁺ = (AᵀA)⁺·Aᵀ, built from the eigenvalues of the small
//! symmetric matrix AᵀA, so that even when the points do not decide the line (all at one x) the answer is the
//! least-squares one with the smallest coefficients, as Moore and Penrose defined it.
//!
//! - `ls_fit`: the best coefficients; `ls_sse`: the total of the squared misses; `ls_misses`: each miss.
//! - `ls_pinv`: the pseudoinverse itself, one row per coefficient: how much each point's y counts.
//! - `ls_sums`: n, Σx, Σx·x, Σy, Σx·y, the numbers in the two normal equations of a line.
//! - `ls_bowl`: the total of squares for a line of slope m whose height is the best for that slope.
//! - `ls_project`: the shadow of one arrow on another, the picture of least squares with two points.
use wasm_bindgen::prelude::*;

// the columns of A for one x: 1, x, x·x, … up to x^degree
fn row(x: f64, k: usize) -> Vec<f64> { (0..k).map(|j| x.powi(j as i32)).collect() }

// AᵀA, a k × k symmetric matrix, row by row
fn ata(xs: &[f64], k: usize) -> Vec<f64> {
    let mut m = vec![0.0; k * k];
    for &x in xs { let r = row(x, k); for i in 0..k { for j in 0..k { m[i * k + j] += r[i] * r[j]; } } }
    m
}

// eigenvalues and eigenvectors of a small symmetric matrix by Jacobi rotations: (values, vectors as columns)
fn eig_sym(mut a: Vec<f64>, k: usize) -> (Vec<f64>, Vec<f64>) {
    let mut v = vec![0.0; k * k];
    for i in 0..k { v[i * k + i] = 1.0; }
    for _ in 0..100 {
        let mut off = 0.0;
        for i in 0..k { for j in 0..k { if i != j { off += a[i * k + j] * a[i * k + j]; } } }
        if off < 1e-30 { break; }
        for p in 0..k {
            for q in p + 1..k {
                let apq = a[p * k + q];
                if apq.abs() < 1e-300 { continue; }
                let theta = (a[q * k + q] - a[p * k + p]) / (2.0 * apq);
                let t = theta.signum() / (theta.abs() + (theta * theta + 1.0).sqrt());
                let t = if theta == 0.0 { 1.0 } else { t };
                let c = 1.0 / (t * t + 1.0).sqrt(); let s = t * c;
                for r in 0..k {
                    let (arp, arq) = (a[r * k + p], a[r * k + q]);
                    a[r * k + p] = c * arp - s * arq; a[r * k + q] = s * arp + c * arq;
                }
                for r in 0..k {
                    let (apr, aqr) = (a[p * k + r], a[q * k + r]);
                    a[p * k + r] = c * apr - s * aqr; a[q * k + r] = s * apr + c * aqr;
                }
                for r in 0..k {
                    let (vrp, vrq) = (v[r * k + p], v[r * k + q]);
                    v[r * k + p] = c * vrp - s * vrq; v[r * k + q] = s * vrp + c * vrq;
                }
            }
        }
    }
    ((0..k).map(|i| a[i * k + i]).collect(), v)
}

// (AᵀA)⁺: the inverse where AᵀA can be inverted, and the pseudoinverse (zero eigenvalues left at zero) where not
fn ata_pinv(xs: &[f64], k: usize) -> Vec<f64> {
    let (vals, vecs) = eig_sym(ata(xs, k), k);
    let top = vals.iter().cloned().fold(0.0f64, f64::max);
    let mut m = vec![0.0; k * k];
    for e in 0..k {
        if vals[e] <= top * 1e-11 || vals[e] <= 0.0 { continue; }
        for i in 0..k { for j in 0..k { m[i * k + j] += vecs[i * k + e] * vecs[j * k + e] / vals[e]; } }
    }
    m
}

/// The pseudoinverse A⁺ for points at xs and a fit of the given degree (1 a line, 2 a parabola): degree + 1
/// rows of xs.len() numbers, flattened. Row j says how much each point's y adds to coefficient cⱼ.
#[wasm_bindgen]
pub fn ls_pinv(xs: &[f64], degree: u32) -> Vec<f64> {
    let k = degree as usize + 1;
    let p = ata_pinv(xs, k);
    let mut out = vec![0.0; k * xs.len()];
    for (n, &x) in xs.iter().enumerate() {
        let r = row(x, k);
        for i in 0..k { out[i * xs.len() + n] = (0..k).map(|j| p[i * k + j] * r[j]).sum(); }
    }
    out
}

/// The best coefficients [c₀, c₁] (y = c₀ + c₁·x) or [c₀, c₁, c₂]: the ones whose squared misses add up least.
#[wasm_bindgen]
pub fn ls_fit(xs: &[f64], ys: &[f64], degree: u32) -> Vec<f64> {
    let k = degree as usize + 1; let n = xs.len().min(ys.len());
    let p = ls_pinv(&xs[..n], degree);
    (0..k).map(|i| (0..n).map(|j| p[i * n + j] * ys[j]).sum()).collect()
}

fn at(c: &[f64], x: f64) -> f64 { c.iter().rev().fold(0.0, |s, &a| s * x + a) }

/// Each point's miss, yᵢ minus the height of the fit at xᵢ (positive: the point is above).
#[wasm_bindgen]
pub fn ls_misses(xs: &[f64], ys: &[f64], c: &[f64]) -> Vec<f64> {
    xs.iter().zip(ys).map(|(&x, &y)| y - at(c, x)).collect()
}

/// The total of the squared misses.
#[wasm_bindgen]
pub fn ls_sse(xs: &[f64], ys: &[f64], c: &[f64]) -> f64 { ls_misses(xs, ys, c).iter().map(|r| r * r).sum() }

/// [n, Σx, Σx·x, Σy, Σx·y]: the numbers in the two normal equations of a straight line,
/// n·b + Σx·m = Σy and Σx·b + Σx·x·m = Σx·y.
#[wasm_bindgen]
pub fn ls_sums(xs: &[f64], ys: &[f64]) -> Vec<f64> {
    let mut s = vec![0.0; 5];
    for (&x, &y) in xs.iter().zip(ys) { s[0] += 1.0; s[1] += x; s[2] += x * x; s[3] += y; s[4] += x * y; }
    s
}

/// For a line of slope m, the best height b = ȳ − m·x̄ and the total of squares it leaves: [b, total].
/// As m varies the totals trace a bowl (a parabola) whose lowest point is the best line.
#[wasm_bindgen]
pub fn ls_bowl(xs: &[f64], ys: &[f64], m: f64) -> Vec<f64> {
    let n = xs.len().min(ys.len()).max(1) as f64;
    let b = (ys.iter().sum::<f64>() - m * xs.iter().sum::<f64>()) / n;
    vec![b, ls_sse(xs, ys, &[b, m])]
}

/// The shadow of arrow (bx, by) on the line along arrow (ax, ay): [t, px, py] with (px, py) = t·(ax, ay) and
/// t = (a·b) ÷ (a·a). The leftover b − p is at right angles to a: the shortest miss.
#[wasm_bindgen]
pub fn ls_project(ax: f64, ay: f64, bx: f64, by: f64) -> Vec<f64> {
    let aa = ax * ax + ay * ay;
    let t = if aa > 0.0 { (ax * bx + ay * by) / aa } else { 0.0 };
    vec![t, t * ax, t * ay]
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64) -> bool { (a - b).abs() < 1e-9 }

    #[test]
    fn points_on_a_line_are_fitted_exactly() {
        let c = ls_fit(&[0.0, 1.0, 2.0], &[1.0, 3.0, 5.0], 1);
        assert!(close(c[0], 1.0) && close(c[1], 2.0));
        assert!(ls_sse(&[0.0, 1.0, 2.0], &[1.0, 3.0, 5.0], &c) < 1e-18);
    }

    #[test]
    fn a_small_worked_example() {
        // (1, 1), (2, 2), (3, 2): slope 1/2, height 2/3, misses −1/6, 1/3, −1/6, total 1/6
        let (xs, ys) = ([1.0, 2.0, 3.0], [1.0, 2.0, 2.0]);
        let c = ls_fit(&xs, &ys, 1);
        assert!(close(c[0], 2.0 / 3.0) && close(c[1], 0.5));
        let r = ls_misses(&xs, &ys, &c);
        assert!(close(r[0], -1.0 / 6.0) && close(r[1], 1.0 / 3.0) && close(r[2], -1.0 / 6.0));
        assert!(close(ls_sse(&xs, &ys, &c), 1.0 / 6.0));
        // the misses balance: Σ r = 0 and Σ x·r = 0 (Aᵀ·r = 0)
        assert!(close(r.iter().sum::<f64>(), 0.0));
        assert!(close(r.iter().zip(&xs).map(|(r, x)| r * x).sum::<f64>(), 0.0));
        // the bowl is lowest at the best slope
        let best = ls_bowl(&xs, &ys, 0.5);
        assert!(close(best[0], 2.0 / 3.0) && close(best[1], 1.0 / 6.0));
        assert!(ls_bowl(&xs, &ys, 0.4)[1] > best[1] && ls_bowl(&xs, &ys, 0.6)[1] > best[1]);
        assert_eq!(ls_sums(&xs, &ys), vec![3.0, 6.0, 14.0, 5.0, 11.0]);
    }

    #[test]
    fn a_parabola_through_its_points() {
        let xs = [-1.0, 0.0, 1.0, 2.0, 3.0];
        let ys: Vec<f64> = xs.iter().map(|x| 2.0 - x + 0.5 * x * x).collect();
        let c = ls_fit(&xs, &ys, 2);
        assert!(close(c[0], 2.0) && close(c[1], -1.0) && close(c[2], 0.5));
    }

    #[test]
    fn the_pseudoinverse_weights() {
        // slope weights are (xᵢ − x̄) ÷ Σ(x − x̄)²: they add to 0 and Σ wᵢ·xᵢ = 1
        let xs = [1.0, 2.0, 4.0, 7.0];
        let p = ls_pinv(&xs, 1);
        let (w0, w1) = (&p[..4], &p[4..]);
        let sxx: f64 = xs.iter().map(|x| (x - 3.5) * (x - 3.5)).sum();
        for i in 0..4 { assert!(close(w1[i], (xs[i] - 3.5) / sxx)); }
        assert!(close(w1.iter().sum(), 0.0) && close(w0.iter().sum(), 1.0));
        assert!(close(w1.iter().zip(&xs).map(|(w, x)| w * x).sum(), 1.0));
        // A⁺·A = I
        assert!(close(w0.iter().zip(&xs).map(|(w, x)| w * x).sum(), 0.0));
    }

    #[test]
    fn undecided_lines_get_the_smallest_coefficients() {
        // both points at x = 2: every line through (2, 2) fits; the pseudoinverse picks the c with the
        // smallest length, c = 2/5·(1, 2)
        let c = ls_fit(&[2.0, 2.0], &[1.0, 3.0], 1);
        assert!(close(c[0], 0.4) && close(c[1], 0.8));
    }

    #[test]
    fn a_shadow_is_at_right_angles() {
        let p = ls_project(2.0, 1.0, 1.0, 3.0);
        assert!(close(p[0], 1.0) && close(p[1], 2.0) && close(p[2], 1.0));
        assert!(close((1.0 - p[1]) * 2.0 + (3.0 - p[2]) * 1.0, 0.0));
    }
}
