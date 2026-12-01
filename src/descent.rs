//! Gradients and gradient descent: feel which way is uphill, step the other way, repeat.
//!
//! Three landscapes f(x, y) on the square −3 ≤ x, y ≤ 3 (`kind`): 0 a round bowl (x·x + y·y) ÷ 2, 1 a long
//! valley (u·u + 6·v·v) ÷ 2 turned by 25° (u along the valley, v across it), 2 hills: three pits of different
//! depths on a gentle bowl. The gradient ∇f = (∂f/∂x, ∂f/∂y) is worked out exactly, and one step of gradient
//! descent with learning rate η is p ← p − η·∇f(p).
//!
//! - `gd_height`, `gd_grad`: f and its gradient at a point; `gd_grid`, `gd_window`: f on a grid for the map.
//! - `gd_path`: the points gradient descent visits from a start, until the steps die out or it flies off.
//! - `gd_bottom`: the bottom of the pit a start rolls into (tiny steps); `gd_curv`: how sharply the
//!   landscape curves there (the eigenvalues of the matrix of second derivatives, and the steep direction).
//! - `gd_1d`: the same on one curve, f(x) = (x − 3)² ÷ 2 + 1, for the first picture.
//! - `gd_line_*`: fitting a line y = m·x + b to points by gradient descent on the mean squared error,
//!   which is how a neural network learns, with two weights instead of millions.
use wasm_bindgen::prelude::*;

const VALLEY_TURN: f64 = 25.0 * std::f64::consts::PI / 180.0;
const VALLEY_STEEP: f64 = 6.0;
// the hills' pits: centre x, centre y, depth, width
const PITS: [[f64; 4]; 3] = [[-1.6, -1.0, 1.2, 0.9], [1.5, 1.2, 0.9, 0.8], [1.2, -1.6, 0.6, 0.6]];
const HILL_BOWL: f64 = 0.06;

fn val(kind: u32, x: f64, y: f64) -> f64 {
    match kind {
        1 => {
            let (c, s) = (VALLEY_TURN.cos(), VALLEY_TURN.sin());
            let (u, v) = (x * c + y * s, -x * s + y * c);
            (u * u + VALLEY_STEEP * v * v) / 2.0
        }
        2 => {
            let mut f = HILL_BOWL * (x * x + y * y);
            for [cx, cy, a, w] in PITS {
                let d2 = (x - cx).powi(2) + (y - cy).powi(2);
                f -= a * (-d2 / (2.0 * w * w)).exp();
            }
            f
        }
        _ => (x * x + y * y) / 2.0,
    }
}

fn grad(kind: u32, x: f64, y: f64) -> (f64, f64) {
    match kind {
        1 => {
            let (c, s) = (VALLEY_TURN.cos(), VALLEY_TURN.sin());
            let (u, v) = (x * c + y * s, -x * s + y * c);
            // ∂f/∂u = u, ∂f/∂v = 6·v, turned back to x and y
            let (fu, fv) = (u, VALLEY_STEEP * v);
            (fu * c - fv * s, fu * s + fv * c)
        }
        2 => {
            let (mut gx, mut gy) = (2.0 * HILL_BOWL * x, 2.0 * HILL_BOWL * y);
            for [cx, cy, a, w] in PITS {
                let d2 = (x - cx).powi(2) + (y - cy).powi(2);
                let e = a * (-d2 / (2.0 * w * w)).exp() / (w * w);
                gx += e * (x - cx);
                gy += e * (y - cy);
            }
            (gx, gy)
        }
        _ => (x, y),
    }
}

#[wasm_bindgen]
pub fn gd_height(kind: u32, x: f64, y: f64) -> f64 { val(kind, x, y) }

#[wasm_bindgen]
pub fn gd_grad(kind: u32, x: f64, y: f64) -> Vec<f64> { let (a, b) = grad(kind, x, y); vec![a, b] }

/// f on an n × n grid over [lo, hi]², row by row from the top (y = hi) down, left to right.
#[wasm_bindgen]
pub fn gd_grid(kind: u32, n: usize, lo: f64, hi: f64) -> Vec<f64> {
    let mut out = Vec::with_capacity(n * n);
    for r in 0..n {
        let y = hi - (hi - lo) * (r as f64 + 0.5) / n as f64;
        for c in 0..n { out.push(val(kind, lo + (hi - lo) * (c as f64 + 0.5) / n as f64, y)); }
    }
    out
}

/// f on an nx × ny grid over x0..x1 (left to right) and y1..y0 (top to bottom), for a zoomed-in window.
#[wasm_bindgen]
pub fn gd_window(kind: u32, nx: usize, ny: usize, x0: f64, x1: f64, y0: f64, y1: f64) -> Vec<f64> {
    let mut out = Vec::with_capacity(nx * ny);
    for r in 0..ny {
        let y = y1 - (y1 - y0) * (r as f64 + 0.5) / ny as f64;
        for c in 0..nx { out.push(val(kind, x0 + (x1 - x0) * (c as f64 + 0.5) / nx as f64, y)); }
    }
    out
}

/// The points visited from (x0, y0) with learning rate eta, as x, y pairs, the start first. Stops when a step
/// is shorter than 1e-4 (arrived), after max_steps, or once the point is more than 40 away (flown off).
#[wasm_bindgen]
pub fn gd_path(kind: u32, x0: f64, y0: f64, eta: f64, max_steps: usize) -> Vec<f64> {
    let (mut x, mut y) = (x0, y0);
    let mut out = vec![x, y];
    for _ in 0..max_steps {
        let (gx, gy) = grad(kind, x, y);
        let (nx, ny) = (x - eta * gx, y - eta * gy);
        if !nx.is_finite() || !ny.is_finite() { break; }
        let step = ((nx - x).powi(2) + (ny - y).powi(2)).sqrt();
        x = nx; y = ny;
        out.push(x); out.push(y);
        if step < 1e-4 || x.hypot(y) > 40.0 { break; }
    }
    out
}

/// The bottom of the pit that (x, y) rolls into, with tiny steps: x, y and the height there.
#[wasm_bindgen]
pub fn gd_bottom(kind: u32, x: f64, y: f64) -> Vec<f64> {
    let (mut x, mut y) = (x, y);
    for _ in 0..200_000 {
        let (gx, gy) = grad(kind, x, y);
        if gx.hypot(gy) < 1e-10 { break; }
        x -= 0.05 * gx; y -= 0.05 * gy;
    }
    vec![x, y, val(kind, x, y)]
}

/// How sharply the landscape curves at (x, y): the two eigenvalues of the matrix of second derivatives
/// (gentle, steep) and the angle of the steep direction, in radians.
#[wasm_bindgen]
pub fn gd_curv(kind: u32, x: f64, y: f64) -> Vec<f64> {
    let h = 1e-4;
    let (ax, ay) = grad(kind, x + h, y);
    let (bx, by) = grad(kind, x - h, y);
    let (cx, cy) = grad(kind, x, y + h);
    let (dx, dy) = grad(kind, x, y - h);
    let (fxx, fyy, fxy) = ((ax - bx) / (2.0 * h), (cy - dy) / (2.0 * h), ((ay - by) + (cx - dx)) / (4.0 * h));
    let mean = (fxx + fyy) / 2.0;
    let r = (((fxx - fyy) / 2.0).powi(2) + fxy * fxy).sqrt();
    let angle = 0.5 * (2.0 * fxy).atan2(fxx - fyy);
    vec![mean - r, mean + r, angle]
}

/// Gradient descent on f(x) = (x − 3)² ÷ 2 + 1, whose slope is x − 3: the x's visited, the start first.
#[wasm_bindgen]
pub fn gd_1d(x0: f64, eta: f64, steps: usize) -> Vec<f64> {
    let mut x = x0;
    let mut out = vec![x];
    for _ in 0..steps { x -= eta * (x - 3.0); out.push(x); }
    out
}

/// The mean squared error of the line y = m·x + b on the points: (1/n)·Σ (yᵢ − m·xᵢ − b)².
#[wasm_bindgen]
pub fn gd_line_loss(xs: &[f64], ys: &[f64], m: f64, b: f64) -> f64 {
    let n = xs.len().max(1) as f64;
    xs.iter().zip(ys).map(|(x, y)| (y - m * x - b).powi(2)).sum::<f64>() / n
}

/// Its gradient (∂E/∂m, ∂E/∂b) = (−(2/n)·Σ xᵢ·rᵢ, −(2/n)·Σ rᵢ), with the misses rᵢ = yᵢ − m·xᵢ − b.
#[wasm_bindgen]
pub fn gd_line_grad(xs: &[f64], ys: &[f64], m: f64, b: f64) -> Vec<f64> {
    let n = xs.len().max(1) as f64;
    let (mut dm, mut db) = (0.0, 0.0);
    for (x, y) in xs.iter().zip(ys) { let r = y - m * x - b; dm -= 2.0 * x * r / n; db -= 2.0 * r / n; }
    vec![dm, db]
}

/// Gradient descent on the line's error from (m0, b0): m, b pairs, the start first; stops early if it flies off.
#[wasm_bindgen]
pub fn gd_line_path(xs: &[f64], ys: &[f64], m0: f64, b0: f64, eta: f64, steps: usize) -> Vec<f64> {
    let (mut m, mut b) = (m0, b0);
    let mut out = vec![m, b];
    for _ in 0..steps {
        let g = gd_line_grad(xs, ys, m, b);
        m -= eta * g[0]; b -= eta * g[1];
        if !m.is_finite() || !b.is_finite() || m.abs() > 1e3 || b.abs() > 1e3 { break; }
        out.push(m); out.push(b);
    }
    out
}

/// The error on an n × n grid of lines: slopes m_lo..m_hi left to right, heights b_hi..b_lo top to bottom.
#[wasm_bindgen]
pub fn gd_line_grid(xs: &[f64], ys: &[f64], n: usize, m_lo: f64, m_hi: f64, b_lo: f64, b_hi: f64) -> Vec<f64> {
    let mut out = Vec::with_capacity(n * n);
    for r in 0..n {
        let b = b_hi - (b_hi - b_lo) * (r as f64 + 0.5) / n as f64;
        for c in 0..n { out.push(gd_line_loss(xs, ys, m_lo + (m_hi - m_lo) * (c as f64 + 0.5) / n as f64, b)); }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, tol: f64) -> bool { (a - b).abs() < tol }

    #[test]
    fn the_gradient_matches_the_slopes_measured_by_small_steps() {
        let h = 1e-6;
        for kind in 0..3 {
            for &(x, y) in &[(0.3, -1.2), (2.0, 1.5), (-1.1, 0.4), (-2.5, -2.5)] {
                let g = gd_grad(kind, x, y);
                let sx = (gd_height(kind, x + h, y) - gd_height(kind, x - h, y)) / (2.0 * h);
                let sy = (gd_height(kind, x, y + h) - gd_height(kind, x, y - h)) / (2.0 * h);
                assert!(close(g[0], sx, 1e-6) && close(g[1], sy, 1e-6), "kind {kind} at ({x}, {y})");
            }
        }
    }

    #[test]
    fn on_the_bowl_each_step_multiplies_the_distance_by_one_minus_eta() {
        // ∇f = (x, y), so p ← p − η·p = (1 − η)·p
        let p = gd_path(0, 2.0, 0.0, 0.5, 1);
        assert!(close(p[2], 1.0, 1e-12) && close(p[3], 0.0, 1e-12));
        let p = gd_path(0, 2.0, -1.0, 1.0, 5);   // η = 1 lands on the bottom in one step
        assert!(close(p[2], 0.0, 1e-12) && close(p[3], 0.0, 1e-12));
        let p = gd_path(0, 1.0, 1.0, 2.5, 100);  // |1 − η| = 1.5 > 1: it flies off
        let (x, y) = (p[p.len() - 2], p[p.len() - 1]);
        assert!(x.hypot(y) > 40.0);
    }

    #[test]
    fn the_valley_converges_only_below_two_over_its_steepness() {
        // curvatures 1 and 6: steps shrink only while |1 − 6·η| < 1, that is η < 1/3
        let c = gd_curv(1, 0.7, -0.2);
        assert!(close(c[0], 1.0, 1e-5) && close(c[1], 6.0, 1e-5));
        let p = gd_path(1, 2.5, 1.0, 0.3, 2000);
        assert!(p[p.len() - 2].hypot(p[p.len() - 1]) < 1e-3);
        let p = gd_path(1, 2.5, 1.0, 0.4, 2000);
        assert!(p[p.len() - 2].hypot(p[p.len() - 1]) > 40.0);
    }

    #[test]
    fn the_hills_have_different_bottoms_for_different_starts() {
        let a = gd_bottom(2, -1.4, -0.8);
        let b = gd_bottom(2, 1.6, 1.0);
        assert!(close(a[0], -1.6, 0.3) && close(a[1], -1.0, 0.3));
        assert!(close(b[0], 1.5, 0.3) && close(b[1], 1.2, 0.3));
        assert!(a[2] < b[2]);   // the left pit is deeper
        for q in [&a, &b] { let g = gd_grad(2, q[0], q[1]); assert!(g[0].hypot(g[1]) < 1e-8); }
        let k = gd_curv(2, a[0], a[1]);
        assert!(k[0] > 0.0 && k[1] >= k[0]);   // a real pit: it curves up every way
    }

    #[test]
    fn one_dimension_shrinks_the_gap_to_three_by_one_minus_eta_each_step() {
        let p = gd_1d(-1.0, 0.25, 4);
        for (k, x) in p.iter().enumerate() { assert!(close(*x, 3.0 - 4.0 * 0.75f64.powi(k as i32), 1e-12)); }
    }

    #[test]
    fn descending_the_lines_error_reaches_the_least_squares_line() {
        let xs = [0.0, 1.0, 2.0, 3.0];
        let ys = [1.0, 2.0, 2.0, 4.0];
        // least squares: m = Σ(x − 1.5)(y − 2.25) ÷ Σ(x − 1.5)² = 4.5 ÷ 5 = 0.9, b = 2.25 − 0.9·1.5 = 0.9
        let p = gd_line_path(&xs, &ys, 0.0, 0.0, 0.1, 3000);
        let (m, b) = (p[p.len() - 2], p[p.len() - 1]);
        assert!(close(m, 0.9, 1e-6) && close(b, 0.9, 1e-6));
        let g = gd_line_grad(&xs, &ys, 0.9, 0.9);
        assert!(close(g[0], 0.0, 1e-12) && close(g[1], 0.0, 1e-12));
        assert!(close(gd_line_loss(&xs, &ys, 0.9, 0.9), 0.175, 1e-12));
        assert_eq!(gd_line_grid(&xs, &ys, 3, 0.0, 2.0, 0.0, 2.0).len(), 9);
        let w = gd_window(0, 2, 1, -1.0, 1.0, 0.0, 2.0);   // cell centres (−0.5, 1) and (0.5, 1)
        assert!(close(w[0], 0.625, 1e-12) && close(w[1], 0.625, 1e-12));
    }
}
