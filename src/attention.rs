//! Attention: each word scores every word with a dot product, turns the scores into weights that add up
//! to 1 (softmax), and takes the weighted average of their meanings.
//!
//! The words are points in a plane (their meanings, picked by hand on the page). A word's key and value
//! are its own point; its query is its point turned by an angle θ (a 2 × 2 turning matrix W_Q), so a word
//! can ask for something other than itself. Scores are multiplied by a sharpness s (in a real model
//! s = 1 ÷ √d, d the length of the vectors).
//!
//! - `att_softmax`: weights from scores, e^(s·score) ÷ the total.
//! - `att_queries`: every word's query, R(θ)·x.
//! - `att_scores`: the matrix of dot products Q·Kᵀ, row i = word i asking.
//! - `att_weights`: softmax of each row of s·Q·Kᵀ; `att_outputs`: each word's weighted average of values.
//! - `att_random_dots`: dot products of random vectors of length d, to show their spread grows like √d.
use wasm_bindgen::prelude::*;

fn softmax(scores: &[f64], s: f64) -> Vec<f64> {
    if scores.is_empty() { return vec![]; }
    // subtract the largest score first, so e^x never overflows; the weights are unchanged
    let m = scores.iter().map(|v| s * v).fold(f64::NEG_INFINITY, f64::max);
    let e: Vec<f64> = scores.iter().map(|v| (s * v - m).exp()).collect();
    let t: f64 = e.iter().sum();
    e.iter().map(|v| v / t).collect()
}

fn turn(theta_deg: f64, x: f64, y: f64) -> (f64, f64) {
    let a = theta_deg.to_radians();
    (a.cos() * x - a.sin() * y, a.sin() * x + a.cos() * y)
}

fn pts(xs: &[f64]) -> Vec<(f64, f64)> { xs.chunks_exact(2).map(|p| (p[0], p[1])).collect() }

#[wasm_bindgen]
pub fn att_softmax(scores: &[f64], s: f64) -> Vec<f64> { softmax(scores, s) }

/// e^(s·score): the positive number a score becomes before the weights are shared out.
#[wasm_bindgen]
pub fn att_exp(score: f64, s: f64) -> f64 { (s * score).exp() }

/// Queries R(θ)·xᵢ for points given as x0, y0, x1, y1, …
#[wasm_bindgen]
pub fn att_queries(xs: &[f64], theta_deg: f64) -> Vec<f64> {
    pts(xs).into_iter().flat_map(|(x, y)| { let (a, b) = turn(theta_deg, x, y); [a, b] }).collect()
}

/// Q·Kᵀ: row i, column j is query i · key j (n × n, row by row).
#[wasm_bindgen]
pub fn att_scores(xs: &[f64], theta_deg: f64) -> Vec<f64> {
    let p = pts(xs);
    let q = pts(&att_queries(xs, theta_deg));
    q.iter().flat_map(|(qx, qy)| p.iter().map(move |(kx, ky)| qx * kx + qy * ky)).collect()
}

/// softmax of each row of s·Q·Kᵀ (n × n, row by row); every row adds up to 1.
#[wasm_bindgen]
pub fn att_weights(xs: &[f64], theta_deg: f64, s: f64) -> Vec<f64> {
    let n = xs.len() / 2;
    att_scores(xs, theta_deg).chunks_exact(n.max(1)).flat_map(|row| softmax(row, s)).collect()
}

/// Each word's new point: Σⱼ wᵢⱼ · vⱼ, with the values vⱼ the points themselves.
#[wasm_bindgen]
pub fn att_outputs(xs: &[f64], theta_deg: f64, s: f64) -> Vec<f64> {
    let p = pts(xs);
    let n = p.len();
    let w = att_weights(xs, theta_deg, s);
    (0..n).flat_map(|i| {
        let (mut x, mut y) = (0.0, 0.0);
        for (j, (vx, vy)) in p.iter().enumerate() { x += w[i * n + j] * vx; y += w[i * n + j] * vy; }
        [x, y]
    }).collect()
}

/// `count` dot products q·k of random vectors of length d whose numbers are independent, mean 0,
/// spread 1 (normal). The same seed gives the same numbers.
#[wasm_bindgen]
pub fn att_random_dots(d: usize, count: usize, seed: u32) -> Vec<f64> {
    let mut st = (seed as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1;
    let mut uni = move || {
        st ^= st << 13; st ^= st >> 7; st ^= st << 17;
        ((st >> 11) as f64 + 0.5) / (1u64 << 53) as f64
    };
    let mut normal = move || {
        let (u, v) = (uni(), uni());
        (-2.0 * u.ln()).sqrt() * (std::f64::consts::TAU * v).cos()
    };
    (0..count).map(|_| (0..d).map(|_| normal() * normal()).sum()).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    const WORDS: [f64; 6] = [2.0, 0.6, -0.6, 1.9, -0.8, -1.9];

    #[test]
    fn softmax_known_values() {
        // softmax(1, 2, 3) = (0.0900, 0.2447, 0.6652)
        let w = att_softmax(&[1.0, 2.0, 3.0], 1.0);
        for (a, b) in w.iter().zip([0.090_030_57, 0.244_728_47, 0.665_240_96]) { assert!((a - b).abs() < 1e-8); }
        // huge scores do not overflow
        let w = att_softmax(&[1000.0, 1001.0], 1.0);
        assert!((w[1] - 1.0 / (1.0 + (-1.0f64).exp())).abs() < 1e-12);
    }

    #[test]
    fn weights_are_shares_of_the_exponentials() {
        assert!((att_exp(0.0, 1.0) - 1.0).abs() < 1e-12 && (att_exp(1.0, 2.0) - 7.389_056_098_930_65).abs() < 1e-12);
        for (scores, s) in [([2.0, 1.0, 0.0], 1.0), ([2.0, 2.0, -2.8], 1.0), ([1.0, 0.0, -1.0], 2.0)] {
            let e: Vec<f64> = scores.iter().map(|v| att_exp(*v, s)).collect();
            let total: f64 = e.iter().sum();
            for (w, x) in att_softmax(&scores, s).iter().zip(&e) { assert!((w - x / total).abs() < 1e-12); }
        }
    }

    #[test]
    fn sharpness_goes_from_average_to_maximum() {
        let w = att_softmax(&[0.3, -2.0, 1.5, 0.9], 0.0);
        assert!(w.iter().all(|v| (v - 0.25).abs() < 1e-12));
        let w = att_softmax(&[0.3, -2.0, 1.5, 0.9], 60.0);
        assert!(w[2] > 0.999_999);
    }

    #[test]
    fn queries_turn() {
        let q = att_queries(&[1.0, 0.0, 0.0, 2.0], 90.0);
        for (a, b) in q.iter().zip([0.0, 1.0, -2.0, 0.0]) { assert!((a - b).abs() < 1e-12); }
    }

    #[test]
    fn scores_are_dot_products() {
        let s = att_scores(&WORDS, 0.0);
        assert_eq!(s.len(), 9);
        // row 0, column 1: (2, 0.6)·(−0.6, 1.9) = −1.2 + 1.14
        assert!((s[1] - (-0.06)).abs() < 1e-12);
        assert!((s[0] - 4.36).abs() < 1e-12);
        // turned by −90°, word 1's query (−0.6, 1.9) becomes (1.9, 0.6): it points at word 0
        let s = att_scores(&WORDS, -90.0);
        assert!((s[3] - (1.9 * 2.0 + 0.6 * 0.6)).abs() < 1e-12);
        let row1 = &s[3..6];
        assert!(row1[0] > row1[1] && row1[0] > row1[2]);
    }

    #[test]
    fn rows_add_to_one_and_outputs_are_averages() {
        let w = att_weights(&WORDS, 30.0, 0.8);
        for r in w.chunks(3) { assert!((r.iter().sum::<f64>() - 1.0).abs() < 1e-12); assert!(r.iter().all(|v| *v > 0.0)); }
        let o = att_outputs(&WORDS, 30.0, 0.8);
        let x = w[3] * 2.0 + w[4] * -0.6 + w[5] * -0.8;
        assert!((o[2] - x).abs() < 1e-12);
        // sharpness 0: every word moves to the plain average of all points
        let o = att_outputs(&WORDS, 0.0, 0.0);
        assert!((o[0] - 0.2).abs() < 1e-12 && (o[5] - 0.2).abs() < 1e-12);
    }

    #[test]
    fn random_dots_spread_like_root_d() {
        for d in [4usize, 64, 256] {
            let v = att_random_dots(d, 20_000, 7);
            let n = v.len() as f64;
            let mean = v.iter().sum::<f64>() / n;
            let sd = (v.iter().map(|x| (x - mean).powi(2)).sum::<f64>() / n).sqrt();
            assert!(mean.abs() < 0.1 * (d as f64).sqrt(), "d {d} mean {mean}");
            assert!((sd / (d as f64).sqrt() - 1.0).abs() < 0.05, "d {d} sd {sd}");
        }
        assert_eq!(att_random_dots(8, 5, 3), att_random_dots(8, 5, 3));
    }
}
