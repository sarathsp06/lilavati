//! The fundamental theorem of calculus: the area under a curve grows as fast as the curve is high.
//!
//! For a curve f and a fixed start a, the area so far is A(x): the area between the curve and the axis
//! from a to x, with area below the axis counted as negative. Two facts make up the theorem:
//!
//! 1. The slope of A at x is the height f(x). The sliver added between x and x + h has an area between
//!    h·(the lowest height in it) and h·(the highest), so sliver ÷ h is squeezed onto f(x) as h shrinks.
//! 2. So any function F whose slope is f differs from A only by a constant, and the area from a to b is
//!    F(b) − F(a): one subtraction instead of a long sum of rectangles.
//!
//! Curves are picked by number:
//!
//! 0. a bath: the flow into it, f(x) = 5 + 10·cos(0.55·x) litres a minute, x in minutes (below zero the
//!    plug is out and it drains faster than it fills); the area so far is the litres in the bath
//! 1. the straight line y = x
//! 2. the parabola y = x·x
//! 3. the sine wave y = sin x
//! 4. the bell curve y = e^(−x·x), whose area has no formula in ordinary functions
//!
//! The sliver, the squeeze and the slope of the area are worked out by adding up (Simpson's rule on a
//! fine grid), never from F, so they are an honest check of the theorem rather than a use of it.
use wasm_bindgen::prelude::*;

const RATE: f64 = 0.55; // how fast the bath's flow swings, in radians a minute

/// The height of curve `kind` at x.
#[wasm_bindgen]
pub fn ftc_f(kind: u32, x: f64) -> f64 {
    match kind {
        0 => 5.0 + 10.0 * (RATE * x).cos(),
        1 => x,
        2 => x * x,
        3 => x.sin(),
        _ => (-(x * x)).exp(),
    }
}

// the area under e^(−t·t) from 0 to x, from its series x − x³/3 + x⁵/10 − x⁷/42 + …
// (term n is (−1)ⁿ·x^(2n+1) ÷ (n!·(2n + 1))); beyond 4.5 it is √π/2 to ten decimal places
fn bell_area(x: f64) -> f64 {
    if x.abs() > 4.5 {
        return x.signum() * std::f64::consts::PI.sqrt() / 2.0;
    }
    let mut term = x;
    let mut sum = x;
    for n in 1..140u32 {
        term *= -(x * x) / n as f64;
        sum += term / (2 * n + 1) as f64;
    }
    sum
}

/// F(x): a function whose slope is curve `kind` (an antiderivative), the one with no constant added.
#[wasm_bindgen]
pub fn ftc_anti(kind: u32, x: f64) -> f64 {
    match kind {
        0 => 5.0 * x + 10.0 / RATE * (RATE * x).sin(),
        1 => x * x / 2.0,
        2 => x * x * x / 3.0,
        3 => -(x.cos()),
        _ => bell_area(x),
    }
}

/// The area so far, A(x): the area under curve `kind` from the start a to x, by one subtraction.
#[wasm_bindgen]
pub fn ftc_area(kind: u32, a: f64, x: f64) -> f64 {
    ftc_anti(kind, x) - ftc_anti(kind, a)
}

/// Where the curve is drawn and where the page starts: [smallest x, largest x, start a, right edge x].
#[wasm_bindgen]
pub fn ftc_domain(kind: u32) -> Vec<f64> {
    let pi = std::f64::consts::PI;
    match kind {
        0 => vec![0.0, 10.0, 0.0, 3.0],
        1 => vec![-2.0, 4.0, 0.0, 3.0],
        2 => vec![-1.5, 2.5, 0.0, 2.0],
        3 => vec![0.0, 2.0 * pi, 0.0, pi / 2.0],
        _ => vec![-3.0, 3.0, -3.0, 0.5],
    }
}

/// n + 1 heights of the curve, evenly spaced from lo to hi.
#[wasm_bindgen]
pub fn ftc_heights(kind: u32, lo: f64, hi: f64, n: u32) -> Vec<f64> {
    let n = n.max(1);
    (0..=n).map(|i| ftc_f(kind, lo + (hi - lo) * i as f64 / n as f64)).collect()
}

/// n + 1 values of the area so far from the start a, evenly spaced from lo to hi.
#[wasm_bindgen]
pub fn ftc_area_curve(kind: u32, a: f64, lo: f64, hi: f64, n: u32) -> Vec<f64> {
    let n = n.max(1);
    (0..=n).map(|i| ftc_area(kind, a, lo + (hi - lo) * i as f64 / n as f64)).collect()
}

// the area under the curve from a to b by Simpson's rule: adding up, with no use of F
fn simpson(kind: u32, a: f64, b: f64, panels: u32) -> f64 {
    let n = 2 * panels.max(1);
    let h = (b - a) / n as f64;
    let mut s = ftc_f(kind, a) + ftc_f(kind, b);
    for i in 1..n {
        let weight = if i % 2 == 1 { 4.0 } else { 2.0 };
        s += weight * ftc_f(kind, a + h * i as f64);
    }
    s * h / 3.0
}

/// The sliver of area between x and x + h: [its area, the lowest height in it, the highest height,
/// its area ÷ h]. h·lowest ≤ area ≤ h·highest, so lowest ≤ area ÷ h ≤ highest.
#[wasm_bindgen]
pub fn ftc_sliver(kind: u32, x: f64, h: f64) -> Vec<f64> {
    let m = 240;
    let (mut lo, mut hi) = (f64::INFINITY, f64::NEG_INFINITY);
    for j in 0..=m {
        let y = ftc_f(kind, x + h * j as f64 / m as f64);
        lo = lo.min(y);
        hi = hi.max(y);
    }
    let area = simpson(kind, x, x + h, 64);
    let ratio = if h != 0.0 { area / h } else { ftc_f(kind, x) };
    // rounding can leave the average a hair outside the grid's lowest and highest; keep it between them
    vec![area, lo, hi, ratio.clamp(lo, hi)]
}

/// The squeeze: for h = h0, h0/2, h0/4 … (`steps` of them), [h, lowest, sliver ÷ h, highest] each.
#[wasm_bindgen]
pub fn ftc_squeeze(kind: u32, x: f64, h0: f64, steps: u32) -> Vec<f64> {
    let mut out = Vec::new();
    let mut h = h0;
    for _ in 0..steps.min(24) {
        let s = ftc_sliver(kind, x, h);
        out.push(h);
        out.push(s[1]);
        out.push(s[3]);
        out.push(s[2]);
        h /= 2.0;
    }
    out
}

/// The slope of the area so far at x, measured: the area between x − e and x + e, divided by its
/// width 2·e. It does not depend on where the area starts.
#[wasm_bindgen]
pub fn ftc_slope_of_area(kind: u32, x: f64, e: f64) -> f64 {
    let e = e.abs().max(1e-9);
    simpson(kind, x - e, x + e, 16) / (2.0 * e)
}

/// The x values between lo and hi where the curve crosses the axis (changes sign).
#[wasm_bindgen]
pub fn ftc_zeros(kind: u32, lo: f64, hi: f64) -> Vec<f64> {
    let n = 400;
    let mut out = Vec::new();
    let mut px = lo;
    let mut py = ftc_f(kind, lo);
    for i in 1..=n {
        let x = lo + (hi - lo) * i as f64 / n as f64;
        let y = ftc_f(kind, x);
        if y == 0.0 {
            continue; // exactly on the axis: wait for the next height that is not
        }
        if py != 0.0 && (py < 0.0) != (y < 0.0) {
            let mut l = px;
            let mut r = x;
            for _ in 0..60 {
                let mid = (l + r) / 2.0;
                if (ftc_f(kind, mid) < 0.0) == (py < 0.0) {
                    l = mid;
                } else {
                    r = mid;
                }
            }
            out.push((l + r) / 2.0);
        }
        px = x;
        py = y;
    }
    out
}

/// The area from a to x split by sign: [area above the axis, area below it (as a positive number)].
/// Above − below = the area so far. (For x left of a the two swap, as the area so far changes sign.)
#[wasm_bindgen]
pub fn ftc_signed(kind: u32, a: f64, x: f64) -> Vec<f64> {
    if x < a {
        let s = ftc_signed(kind, x, a);
        return vec![s[1], s[0]];
    }
    let mut cuts = vec![a];
    cuts.extend(ftc_zeros(kind, a, x));
    cuts.push(x);
    let (mut up, mut down) = (0.0, 0.0);
    for w in cuts.windows(2) {
        let v = ftc_area(kind, w[0], w[1]);
        if v >= 0.0 {
            up += v;
        } else {
            down -= v;
        }
    }
    vec![up, down]
}

/// A Riemann sum for the area from a to b: n rectangles, each as tall as the curve at its middle.
#[wasm_bindgen]
pub fn ftc_sum(kind: u32, a: f64, b: f64, n: u32) -> f64 {
    let n = n.max(1);
    let dx = (b - a) / n as f64;
    (0..n).map(|i| dx * ftc_f(kind, a + dx * (i as f64 + 0.5))).sum()
}

/// That sum for n = 1, 2, 4, … up to 2^(steps−1) rectangles.
#[wasm_bindgen]
pub fn ftc_sums_doubling(kind: u32, a: f64, b: f64, steps: u32) -> Vec<f64> {
    (0..steps.min(20)).map(|k| ftc_sum(kind, a, b, 1 << k)).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    const PI: f64 = std::f64::consts::PI;

    #[test]
    fn areas_known_by_hand() {
        // under y = x from 0 to 3: a triangle, ½·3·3
        assert!((ftc_area(1, 0.0, 3.0) - 4.5).abs() < 1e-12);
        assert!((ftc_area(2, 0.0, 2.0) - 8.0 / 3.0).abs() < 1e-12);
        assert!((ftc_area(3, 0.0, PI) - 2.0).abs() < 1e-12);
        assert!(ftc_area(3, 0.0, 2.0 * PI).abs() < 1e-12);
        // the whole bell: √π; half of it from 0 on
        assert!((ftc_area(4, -6.0, 6.0) - PI.sqrt()).abs() < 1e-9);
        assert!((ftc_anti(4, 1.0) - 0.746_824_132_812_427).abs() < 1e-12);
        // the bath after 10 minutes: 50 + (10 ÷ 0.55)·sin(5.5) litres
        assert!((ftc_area(0, 0.0, 10.0) - (50.0 + 10.0 / 0.55 * 5.5f64.sin())).abs() < 1e-12);
    }

    #[test]
    fn the_slope_of_f_big_is_f() {
        // F really is a function whose slope is f, for every curve
        for kind in 0..5 {
            let d = ftc_domain(kind);
            for i in 0..=20 {
                let x = d[0] + (d[1] - d[0]) * i as f64 / 20.0;
                let e = 1e-5;
                let slope = (ftc_anti(kind, x + e) - ftc_anti(kind, x - e)) / (2.0 * e);
                assert!((slope - ftc_f(kind, x)).abs() < 1e-6, "kind {kind} x {x}: {slope}");
            }
        }
    }

    #[test]
    fn the_slope_of_the_area_is_the_height() {
        // measured by adding up, not from F
        for kind in 0..5 {
            let d = ftc_domain(kind);
            for i in 0..=20 {
                let x = d[0] + (d[1] - d[0]) * i as f64 / 20.0;
                let s = ftc_slope_of_area(kind, x, 1e-3);
                assert!((s - ftc_f(kind, x)).abs() < 1e-5, "kind {kind} x {x}: {s}");
            }
        }
    }

    #[test]
    fn the_sliver_is_squeezed() {
        for kind in 0..5 {
            let d = ftc_domain(kind);
            for i in 0..=10 {
                let x = d[0] + (d[1] - d[0]) * i as f64 / 10.0;
                let q = ftc_squeeze(kind, x, (d[1] - d[0]) / 8.0, 10);
                assert_eq!(q.len(), 40);
                let mut width = f64::INFINITY;
                for s in q.chunks(4) {
                    assert!(s[1] <= s[2] && s[2] <= s[3], "kind {kind} x {x}: {s:?}");
                    assert!(s[3] - s[1] <= width + 1e-12);
                    width = s[3] - s[1];
                }
                // after nine halvings the lowest, the average and the highest all sit on f(x)
                let last = &q[36..40];
                let fx = ftc_f(kind, x);
                assert!((last[1] - fx).abs() < 0.02 && (last[2] - fx).abs() < 0.02 && (last[3] - fx).abs() < 0.02);
            }
        }
        // by hand: under y = x from 1 to 1.5 the sliver is a trapezoid, ½·(1 + 1.5)·0.5
        let s = ftc_sliver(1, 1.0, 0.5);
        assert!((s[0] - 0.625).abs() < 1e-12 && (s[1] - 1.0).abs() < 1e-12 && (s[2] - 1.5).abs() < 1e-12 && (s[3] - 1.25).abs() < 1e-12);
    }

    #[test]
    fn the_sliver_agrees_with_the_subtraction() {
        for kind in 0..5 {
            let d = ftc_domain(kind);
            let s = ftc_sliver(kind, d[3], 0.4);
            assert!((s[0] - ftc_area(kind, d[3], d[3] + 0.4)).abs() < 1e-9, "kind {kind}");
        }
    }

    #[test]
    fn many_rectangles_or_one_subtraction() {
        for kind in 0..5 {
            let d = ftc_domain(kind);
            let (a, b) = (d[2], d[3]);
            let exact = ftc_area(kind, a, b);
            assert!((ftc_sum(kind, a, b, 1024) - exact).abs() < 1e-5, "kind {kind}");
            let s = ftc_sums_doubling(kind, a, b, 11);
            assert_eq!(s.len(), 11);
            assert!((s[10] - ftc_sum(kind, a, b, 1024)).abs() < 1e-12);
        }
        // one middle rectangle under y = x·x from 0 to 2: 2 wide, (1)² high
        assert!((ftc_sum(2, 0.0, 2.0, 1) - 2.0).abs() < 1e-12);
    }

    #[test]
    fn crossings_and_signed_areas() {
        // the bath's flow is 0 where cos(0.55·x) = −½
        let z = ftc_zeros(0, 0.0, 10.0);
        assert_eq!(z.len(), 2);
        assert!((z[0] - 2.0 * PI / 3.0 / 0.55).abs() < 1e-9 && (z[1] - 4.0 * PI / 3.0 / 0.55).abs() < 1e-9);
        // y = x crosses at 0, even though 0 is on the grid; y = x·x only touches, so it does not count
        let z = ftc_zeros(1, -2.0, 4.0);
        assert!(z.len() == 1 && z[0].abs() < 1e-9);
        assert!(ftc_zeros(2, -1.5, 2.5).is_empty());
        assert!(ftc_zeros(4, -3.0, 3.0).is_empty());
        // one whole wave: 2 above, 2 below
        let s = ftc_signed(3, 0.0, 2.0 * PI);
        assert!((s[0] - 2.0).abs() < 1e-9 && (s[1] - 2.0).abs() < 1e-9);
        for kind in 0..5 {
            let d = ftc_domain(kind);
            let s = ftc_signed(kind, d[0], d[1]);
            assert!((s[0] - s[1] - ftc_area(kind, d[0], d[1])).abs() < 1e-9, "kind {kind}");
            assert!(s[0] >= 0.0 && s[1] >= 0.0);
            let back = ftc_signed(kind, d[1], d[0]);
            assert!((back[0] - s[1]).abs() < 1e-12 && (back[1] - s[0]).abs() < 1e-12);
        }
    }

    #[test]
    fn moving_the_start_adds_a_constant() {
        for kind in 0..5 {
            let d = ftc_domain(kind);
            let (a1, a2) = (d[0], (d[0] + d[1]) / 2.0);
            let c1 = ftc_area_curve(kind, a1, d[0], d[1], 30);
            let c2 = ftc_area_curve(kind, a2, d[0], d[1], 30);
            assert_eq!(c1.len(), 31);
            let gap = ftc_area(kind, a1, a2);
            for (u, v) in c1.iter().zip(&c2) {
                assert!((u - v - gap).abs() < 1e-9, "kind {kind}");
            }
            // the area so far is 0 at its own start
            assert!(c1[0].abs() < 1e-12);
            assert_eq!(ftc_heights(kind, d[0], d[1], 30).len(), 31);
        }
    }
}
