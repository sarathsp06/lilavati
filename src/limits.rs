//! Limits: what the values of f(x) close in on as x closes in on a point a, without x ever being a.
//!
//! "The limit of f(x) as x approaches a is L" means: name any tolerance ε (epsilon), however small, and
//! there is a window around a, δ (delta) wide on each side, in which every f(x) (leaving out x = a itself)
//! is within ε of L. The functions are picked by number:
//!
//! 0. (x·x − 1) ÷ (x − 1) near a = 1: 0 ÷ 0 at 1 itself, limit 2. It is the slope of the line through
//!    (1, 1) and (x, x·x) on the parabola y = x·x.
//! 1. sin(x) ÷ x near a = 0 (x in radians): 0 ÷ 0 at 0, limit 1. The slope from (0, 0) to (x, sin x).
//! 2. a jump at a = 2: x ÷ 2 before 2, x ÷ 2 + 1 from 2 on. Left limit 1, right limit 2, so no limit.
//! 3. sin(1 ÷ x) near a = 0: swings between −1 and 1 faster and faster, no limit.
//! 4. x·sin(1 ÷ x) near a = 0: the same wobble squeezed between −x and x, limit 0.
//!
//! Also here: the halfway walk (1/2 + 1/4 + 1/8 + … closing in on 1), for Zeno's paradox.
use wasm_bindgen::prelude::*;

const NAN: f64 = f64::NAN;

/// The value of function `kind` at x; NaN where it has none (0 ÷ 0 at the point itself).
#[wasm_bindgen]
pub fn limits_f(kind: u32, x: f64) -> f64 {
    match kind {
        0 => (x * x - 1.0) / (x - 1.0),
        1 => x.sin() / x,
        2 => if x < 2.0 { 0.5 * x } else { 0.5 * x + 1.0 },
        3 => if x == 0.0 { NAN } else { (1.0 / x).sin() },
        _ => if x == 0.0 { NAN } else { x * (1.0 / x).sin() },
    }
}

/// What is known about function `kind`: [a, the limit L, the limit from the left, the limit from the right,
/// the value at a, half the width of the picture, lowest y, highest y]. NaN stands for "there is none".
#[wasm_bindgen]
pub fn limits_info(kind: u32) -> Vec<f64> {
    match kind {
        0 => vec![1.0, 2.0, 2.0, 2.0, NAN, 2.0, -0.5, 4.5],
        1 => vec![0.0, 1.0, 1.0, 1.0, NAN, 7.0, -0.6, 1.6],
        2 => vec![2.0, NAN, 1.0, 2.0, 2.0, 2.0, -0.5, 3.5],
        3 => vec![0.0, NAN, NAN, NAN, NAN, 1.0, -1.6, 1.6],
        _ => vec![0.0, 0.0, 0.0, 0.0, NAN, 1.0, -1.0, 1.0],
    }
}

/// The top and the bottom of the division at x, for the functions that are one (0 and 1): [top, bottom].
/// Both go to 0 as x goes to a. NaN for the other functions.
#[wasm_bindgen]
pub fn limits_parts(kind: u32, x: f64) -> Vec<f64> {
    match kind {
        0 => vec![x * x - 1.0, x - 1.0],
        1 => vec![x.sin(), x],
        _ => vec![NAN, NAN],
    }
}

fn inside(kind: u32, l: f64, eps: f64, a: f64, d: f64) -> bool {
    (limits_f(kind, a - d) - l).abs() < eps && (limits_f(kind, a + d) - l).abs() < eps
}

// the edge between a distance that is inside the band (lo) and one that is not (hi)
fn edge(kind: u32, l: f64, eps: f64, a: f64, mut lo: f64, mut hi: f64) -> f64 {
    for _ in 0..50 {
        let m = 0.5 * (lo + hi);
        if inside(kind, l, eps, a, m) { lo = m } else { hi = m }
    }
    lo
}

/// The reply to a challenge: the widest window around a, δ on each side and at most `w`, in which every
/// f(x) with x ≠ a is closer than `eps` to `l`. 0 when no window works, however narrow.
#[wasm_bindgen]
pub fn limits_window(kind: u32, l: f64, eps: f64, w: f64) -> f64 {
    if !(eps > 0.0) || !(w > 0.0) || !l.is_finite() { return 0.0; }
    let a = limits_info(kind)[0];
    match kind {
        // sin(1 ÷ x) reaches both 1 and −1 inside every window
        3 => if eps > 1.0 + l.abs() { w } else { 0.0 },
        4 => {
            // close to 0 the values are close to 0, so l itself must be inside the band
            if l.abs() >= eps { return 0.0; }
            // |x·sin(1 ÷ x)| ≤ |x|: nothing leaves the band before |x| = eps − |l|
            let safe = eps - l.abs();
            if safe >= w { return w; }
            // walk outward wobble by wobble: t = 1 ÷ distance, in steps much shorter than one swing
            let (mut t, t_end, mut last) = (1.0 / safe, 1.0 / w, safe);
            while t > t_end {
                t = (t - 0.02).max(t_end);
                let d = 1.0 / t;
                if !inside(kind, l, eps, a, d) { return edge(kind, l, eps, a, last, d); }
                last = d;
            }
            w
        }
        _ => {
            // smooth on each side of a: look outward from very near a, each step 1 % further
            let mut d = w * 1e-9;
            if !inside(kind, l, eps, a, d) { return 0.0; }
            let mut last = d;
            while d < w {
                d = (d * 1.01).min(w);
                if !inside(kind, l, eps, a, d) { return edge(kind, l, eps, a, last, d); }
                last = d;
            }
            w
        }
    }
}

/// The halfway walk: how far you have gone after 1, 2, … n steps, each half of what was left:
/// 1/2, 3/4, 7/8, … (the running totals of 1/2 + 1/4 + 1/8 + …).
#[wasm_bindgen]
pub fn limits_zeno(n: u32) -> Vec<f64> {
    let mut left = 1.0;
    (0..n.min(60)).map(|_| { left *= 0.5; 1.0 - left }).collect()
}

/// The first step of the halfway walk after which what is left, 1 ÷ 2ⁿ, is smaller than `eps` (and stays so).
#[wasm_bindgen]
pub fn limits_zeno_steps(eps: f64) -> u32 {
    if !(eps > 0.0) { return 60; }
    let (mut n, mut left) = (0, 1.0);
    while left >= eps && n < 60 { left *= 0.5; n += 1; }
    n
}

/// The largest x below `d` where sin(1 ÷ x) is exactly `sign` (1 or −1): a peak or a trough inside the window.
#[wasm_bindgen]
pub fn limits_wobble_peak(d: f64, sign: f64) -> f64 {
    use std::f64::consts::PI;
    if !(d > 0.0) { return NAN; }
    // sin(t) = ±1 at t = ±π/2 + 2πk; we need t = 1 ÷ x > 1 ÷ d
    let phase = if sign >= 0.0 { PI / 2.0 } else { 3.0 * PI / 2.0 };
    let k = ((1.0 / d - phase) / (2.0 * PI)).floor() + 1.0;
    1.0 / (phase + 2.0 * PI * k.max(0.0))
}

/// The curve whose slope the limit is about, for the last step: sin x for function 1, x·x for the others.
#[wasm_bindgen]
pub fn limits_base(kind: u32, x: f64) -> f64 { if kind == 1 { x.sin() } else { x * x } }

/// The line through the fixed point of the base curve and the point at x: [x₀, y₀, y at x, rise, run, slope].
/// At x = x₀ the rise and the run are both 0 and the slope is NaN.
#[wasm_bindgen]
pub fn limits_secant(kind: u32, x: f64) -> Vec<f64> {
    let x0 = if kind == 1 { 0.0 } else { 1.0 };
    let (y0, y) = (limits_base(kind, x0), limits_base(kind, x));
    vec![x0, y0, y, y - y0, x - x0, (y - y0) / (x - x0)]
}

/// The slope of the base curve at its fixed point: the limit of the slopes above (1 for sin at 0, 2 for x·x at 1).
#[wasm_bindgen]
pub fn limits_tangent(kind: u32) -> f64 { if kind == 1 { 1.0 } else { 2.0 } }

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn values_close_in_on_the_limit() {
        for kind in [0, 1, 4] {
            let i = limits_info(kind);
            for d in [1e-2, 1e-4, 1e-6] {
                assert!((limits_f(kind, i[0] + d) - i[1]).abs() < 3.0 * d, "kind {kind} right {d}");
                assert!((limits_f(kind, i[0] - d) - i[1]).abs() < 3.0 * d, "kind {kind} left {d}");
            }
        }
    }

    #[test]
    fn no_value_at_the_point_itself() {
        for kind in [0, 1, 3, 4] { assert!(limits_f(kind, limits_info(kind)[0]).is_nan()); }
        assert_eq!(limits_f(2, 2.0), 2.0);
        let p = limits_parts(0, 1.0);
        assert_eq!((p[0], p[1]), (0.0, 0.0));
    }

    #[test]
    fn the_jump_has_two_sides() {
        assert!((limits_f(2, 2.0 - 1e-9) - 1.0).abs() < 1e-8);
        assert!((limits_f(2, 2.0 + 1e-9) - 2.0).abs() < 1e-8);
        assert!(limits_info(2)[1].is_nan());
    }

    #[test]
    fn window_for_the_hole_is_the_tolerance() {
        // (x·x − 1) ÷ (x − 1) is x + 1 away from 1, so |f − 2| = |x − 1|: δ = ε
        for eps in [0.5, 0.1, 0.003] {
            assert!((limits_window(0, 2.0, eps, 2.0) - eps).abs() < 1e-6, "eps {eps}");
        }
        assert_eq!(limits_window(0, 2.0, 5.0, 2.0), 2.0);
    }

    #[test]
    fn window_keeps_the_curve_in_the_band() {
        for kind in [0, 1, 4] {
            let i = limits_info(kind);
            for eps in [0.3, 0.05, 0.002] {
                let d = limits_window(kind, i[1], eps, i[5]);
                assert!(d > 0.0, "kind {kind} eps {eps}");
                for j in 1..2000 {
                    let x = d * j as f64 / 2000.0;
                    assert!((limits_f(kind, i[0] + x) - i[1]).abs() < eps + 1e-9);
                    assert!((limits_f(kind, i[0] - x) - i[1]).abs() < eps + 1e-9);
                }
                // and it is the widest: a little further out, the curve is on the edge of the band or past it
                if d < i[5] {
                    let out = (1..200).any(|j| {
                        let x = d * (1.0 + 0.02 * j as f64 / 200.0);
                        (limits_f(kind, i[0] + x) - i[1]).abs() >= eps - 1e-6 || (limits_f(kind, i[0] - x) - i[1]).abs() >= eps - 1e-6
                    });
                    assert!(out, "kind {kind} eps {eps}: window {d} could be wider");
                }
            }
        }
    }

    #[test]
    fn sin_x_over_x_window() {
        // sin(x) ÷ x = 0.9 at x ≈ 0.78668
        assert!((limits_window(1, 1.0, 0.1, 7.0) - 0.78668).abs() < 1e-4);
    }

    #[test]
    fn wrong_target_fails_for_small_tolerances() {
        assert!(limits_window(0, 2.5, 1.0, 2.0) > 0.0);   // generous: 2 is within 1 of 2.5
        assert_eq!(limits_window(0, 2.5, 0.2, 2.0), 0.0); // strict: nothing near 2 is within 0.2 of 2.5
    }

    #[test]
    fn jump_and_wobble_have_no_window() {
        for l in [1.0, 1.5, 2.0] { assert_eq!(limits_window(2, l, 0.4, 2.0), 0.0); }
        assert!(limits_window(2, 1.5, 0.6, 2.0) > 0.0);
        for l in [-1.0, 0.0, 0.7] { assert_eq!(limits_window(3, l, 0.9, 1.0), 0.0); }
        assert_eq!(limits_window(3, 0.0, 1.2, 1.0), 1.0);
    }

    #[test]
    fn zeno_walk() {
        let s = limits_zeno(5);
        assert_eq!(s, vec![0.5, 0.75, 0.875, 0.9375, 0.96875]);
        assert_eq!(limits_zeno_steps(0.05), 5);   // 1/32 = 0.03125 < 0.05 ≤ 1/16
        assert_eq!(limits_zeno_steps(0.5), 2);    // 1/2 is not smaller than 0.5; 1/4 is
        assert_eq!(limits_zeno_steps(0.001), 10); // 1/1024
        assert_eq!(limits_zeno_steps(1.0), 1);
    }

    #[test]
    fn wobble_peaks_are_inside_the_window() {
        for d in [1.0, 0.1, 0.003] {
            let (p, q) = (limits_wobble_peak(d, 1.0), limits_wobble_peak(d, -1.0));
            assert!(p > 0.0 && p < d && q > 0.0 && q < d);
            assert!(((1.0 / p).sin() - 1.0).abs() < 1e-9 && ((1.0 / q).sin() + 1.0).abs() < 1e-9);
        }
    }

    #[test]
    fn secant_slopes_are_the_functions() {
        for kind in [0, 1] {
            let a = limits_info(kind)[0];
            for d in [0.5, -0.3, 0.01] {
                let s = limits_secant(kind, a + d);
                assert!((s[5] - limits_f(kind, a + d)).abs() < 1e-12);
                assert!((s[3] / s[4] - s[5]).abs() < 1e-12);
            }
            assert!((limits_secant(kind, a + 1e-7)[5] - limits_tangent(kind)).abs() < 1e-6);
            assert!(limits_secant(kind, a)[5].is_nan());
        }
    }
}
