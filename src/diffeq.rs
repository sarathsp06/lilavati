//! Differential equations: a rule that gives how fast a quantity y is changing from its value now, y′ = f(y),
//! and the curves that obey it.
//!
//! Three rules, picked by number, each with one rate constant k:
//!
//! 0. cooling          y′ = −k·(y − 20)            a cup of coffee in a 20 °C room (Newton's law of cooling)
//! 1. growth           y′ = k·y                    bacteria with room to spare
//! 2. growth to a ceiling   y′ = k·y·(1 − y ÷ 1000)   fish in a pond that feeds 1000 (the logistic equation)
//!
//! Each has a formula for its solution from a starting value y₀, so Euler's method (new y = y + rate·h) can be
//! compared with the truth. The spring at the end is the second-order example: two linked rules, no shortcut.
use wasm_bindgen::prelude::*;

/// The room temperature the coffee cools towards, in °C.
pub const ROOM: f64 = 20.0;
/// How many fish the pond can feed.
pub const CEILING: f64 = 1000.0;

/// The fixed level in rule `kind`: the room temperature, nothing (0) for plain growth, the ceiling.
#[wasm_bindgen]
pub fn ode_level(kind: u32) -> f64 {
    match kind { 0 => ROOM, 1 => 0.0, _ => CEILING }
}

/// The rule itself: the rate of change y′ when the quantity is y.
#[wasm_bindgen]
pub fn ode_rate(kind: u32, y: f64, k: f64) -> f64 {
    match kind {
        0 => -k * (y - ROOM),
        1 => k * y,
        _ => k * y * (1.0 - y / CEILING),
    }
}

/// The one number the starting value fixes in the solution's formula:
/// cooling y = 20 + C·e^(−k·t) with C = y₀ − 20; growth y = C·e^(k·t) with C = y₀;
/// ceiling y = 1000 ÷ (1 + C·e^(−k·t)) with C = 1000 ÷ y₀ − 1.
#[wasm_bindgen]
pub fn ode_constant(kind: u32, y0: f64) -> f64 {
    match kind {
        0 => y0 - ROOM,
        1 => y0,
        _ => CEILING / y0 - 1.0,
    }
}

/// The exact solution: the value a time t after starting at y₀ (t may be negative: before the start).
/// NaN where the curve does not exist (a pond above its ceiling has no past beyond a certain moment).
#[wasm_bindgen]
pub fn ode_exact(kind: u32, y0: f64, k: f64, t: f64) -> f64 {
    match kind {
        0 => ROOM + (y0 - ROOM) * (-k * t).exp(),
        1 => y0 * (k * t).exp(),
        _ => {
            if y0 == 0.0 { return 0.0; }
            let d = 1.0 + (CEILING / y0 - 1.0) * (-k * t).exp();
            // between 0 and the ceiling d stays above 1; above the ceiling, or below 0, it reaches 0 at one moment
            // and the curve runs off to infinity there
            if y0 > CEILING && d <= 0.0 { return f64::NAN; }
            if y0 < 0.0 && d >= 0.0 { return f64::NAN; }
            CEILING / d
        }
    }
}

/// The exact curve at n + 1 evenly spaced times from t0 to t1 after the start.
#[wasm_bindgen]
pub fn ode_curve(kind: u32, y0: f64, k: f64, t0: f64, t1: f64, n: u32) -> Vec<f64> {
    let n = n.clamp(1, 4000);
    (0..=n).map(|i| ode_exact(kind, y0, k, t0 + (t1 - t0) * i as f64 / n as f64)).collect()
}

/// Euler's method: `steps` steps of length h from y₀, each one new y = y + rate·h.
/// Returns steps + 1 values, the first being y₀.
#[wasm_bindgen]
pub fn ode_euler(kind: u32, y0: f64, k: f64, h: f64, steps: u32) -> Vec<f64> {
    let steps = steps.min(100_000);
    let mut out = Vec::with_capacity(steps as usize + 1);
    let mut y = y0;
    out.push(y);
    for _ in 0..steps {
        y += ode_rate(kind, y, k) * h;
        out.push(y);
    }
    out
}

/// The biggest gap between Euler's values and the exact curve, over the steps that fit in a time t_end.
#[wasm_bindgen]
pub fn ode_gap(kind: u32, y0: f64, k: f64, h: f64, t_end: f64) -> f64 {
    if !(h > 0.0) { return f64::NAN; }
    let steps = (t_end / h + 1e-9).floor() as u32;
    ode_euler(kind, y0, k, h, steps).iter().enumerate()
        .map(|(i, y)| (y - ode_exact(kind, y0, k, i as f64 * h)).abs())
        .fold(0.0, f64::max)
}

/// The values where the rate is zero, so a start there never moves: the equilibria.
#[wasm_bindgen]
pub fn ode_equilibria(kind: u32) -> Vec<f64> {
    match kind { 0 => vec![ROOM], 1 => vec![0.0], _ => vec![0.0, CEILING] }
}

/// Whether nearby curves run towards the equilibrium y (true) or away from it (false), for k > 0:
/// towards when the rate is positive just below it and negative just above.
#[wasm_bindgen]
pub fn ode_stable(kind: u32, y: f64, k: f64) -> bool {
    let e = 1e-3 * (1.0 + y.abs());
    ode_rate(kind, y - e, k) > 0.0 && ode_rate(kind, y + e, k) < 0.0
}

/// A weight on a spring, y″ = −y, as two linked rules: position′ = velocity, velocity′ = −position.
/// Euler's method from position 1, velocity 0. Returns position, velocity pairs, steps + 1 of them.
#[wasm_bindgen]
pub fn ode_spring(h: f64, steps: u32) -> Vec<f64> {
    let steps = steps.min(100_000);
    let (mut x, mut v) = (1.0f64, 0.0f64);
    let mut out = Vec::with_capacity(2 * steps as usize + 2);
    out.extend([x, v]);
    for _ in 0..steps {
        let (nx, nv) = (x + v * h, v - x * h);
        x = nx; v = nv;
        out.extend([x, v]);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: f64, b: f64, tol: f64) -> bool { (a - b).abs() <= tol }

    #[test]
    fn the_exact_curves_obey_their_rules() {
        // the slope of the curve, measured over a tiny stretch, is what the rule says at that height
        for (kind, y0, k) in [(0, 90.0, 0.05), (0, 5.0, 0.12), (1, 2.0, 0.5), (2, 50.0, 0.5), (2, 1400.0, 0.3)] {
            for t in [0.0, 1.0, 3.5, 10.0] {
                let d = 1e-5;
                let slope = (ode_exact(kind, y0, k, t + d) - ode_exact(kind, y0, k, t - d)) / (2.0 * d);
                let y = ode_exact(kind, y0, k, t);
                assert!(close(slope, ode_rate(kind, y, k), 1e-5 * (1.0 + y.abs())), "kind {kind} t {t}: {slope}");
            }
            assert!(close(ode_exact(kind, y0, k, 0.0), y0, 1e-9));
        }
    }

    #[test]
    fn coffee_numbers_on_the_page() {
        // 90 °C in a 20 °C room, k = 0.05 per minute: the rate at the start is −3.5 °C per minute
        assert!(close(ode_rate(0, 90.0, 0.05), -3.5, 1e-12));
        // after 10 minutes 20 + 70·e^(−0.5) = 62.46, after an hour 23.49
        assert!(close(ode_exact(0, 90.0, 0.05, 10.0), 62.457, 1e-3));
        assert!(close(ode_exact(0, 90.0, 0.05, 60.0), 23.485, 1e-3));
        // Euler with 5-minute steps: 90 → 72.5 → 59.375 → 49.53
        let e = ode_euler(0, 90.0, 0.05, 5.0, 3);
        for (got, want) in e.iter().zip([90.0, 72.5, 59.375, 49.53125]) { assert!(close(*got, want, 1e-12)); }
        // k·h = 1: one step lands exactly on the room; k·h = 1.2: it overshoots to 6 °C, colder than the room
        assert!(close(ode_euler(0, 90.0, 0.05, 20.0, 1)[1], 20.0, 1e-12));
        let o = ode_euler(0, 90.0, 0.06, 20.0, 3);
        for (got, want) in o.iter().zip([90.0, 6.0, 22.8, 19.44]) { assert!(close(*got, want, 1e-9)); }
        assert_eq!(ode_constant(0, 90.0), 70.0);
    }

    #[test]
    fn halving_the_step_about_halves_the_gap() {
        for (kind, y0, k, h, t) in [(0, 90.0, 0.05, 2.0, 60.0), (1, 2.0, 0.5, 0.1, 8.0), (2, 50.0, 0.5, 0.25, 20.0)] {
            let (a, b, c) = (ode_gap(kind, y0, k, h, t), ode_gap(kind, y0, k, h / 2.0, t), ode_gap(kind, y0, k, h / 4.0, t));
            assert!(a / b > 1.8 && a / b < 2.3 && b / c > 1.8 && b / c < 2.3, "kind {kind}: {a} {b} {c}");
        }
        // a start on an equilibrium never moves, so Euler is exact there
        assert_eq!(ode_gap(0, 20.0, 0.05, 5.0, 60.0), 0.0);
        assert_eq!(ode_gap(2, 1000.0, 0.5, 1.0, 20.0), 0.0);
    }

    #[test]
    fn equilibria_and_which_way_curves_run() {
        for kind in 0..3 {
            for y in ode_equilibria(kind) { assert_eq!(ode_rate(kind, y, 0.3), 0.0); }
        }
        assert!(ode_stable(0, 20.0, 0.05));        // everything ends at room temperature
        assert!(!ode_stable(1, 0.0, 0.5));         // one bacterium is enough to leave 0
        assert!(!ode_stable(2, 0.0, 0.5) && ode_stable(2, 1000.0, 0.5));
        // from above and below, the pond closes in on 1000; from 0 exactly it stays empty
        assert!(close(ode_exact(2, 50.0, 0.5, 40.0), 1000.0, 1e-4) && close(ode_exact(2, 1400.0, 0.5, 40.0), 1000.0, 1e-4));
        assert_eq!(ode_exact(2, 0.0, 0.5, 40.0), 0.0);
    }

    #[test]
    fn the_pond_above_its_ceiling_has_a_short_past() {
        // 1400 fish, k = 0.5: 1 + (1000/1400 − 1)·e^(0.5·s) = 0 at s = 2·ln 3.5 = 2.51 years back
        let back = 2.0 * 3.5f64.ln();
        assert!(ode_exact(2, 1400.0, 0.5, -(back - 0.01)) > 1e4);
        assert!(ode_exact(2, 1400.0, 0.5, -(back + 0.01)).is_nan());
        let c = ode_curve(2, 50.0, 0.5, 0.0, 20.0, 40);
        assert!(c.len() == 41 && c.windows(2).all(|w| w[1] > w[0]) && c[40] < 1000.0);
    }

    #[test]
    fn giant_steps_on_the_pond_bounce() {
        // k·h = 2.4: Euler's values never settle; they end up hopping between two numbers either side of 1000.
        // (The stepped rule is the logistic map with r = 1 + k·h = 3.4.)
        let e = ode_euler(2, 50.0, 0.6, 4.0, 400);
        let (a, b) = (e[398], e[399]);
        assert!(close(e[400], a, 1e-6) && (a - b).abs() > 300.0 && (a - 1000.0) * (b - 1000.0) < 0.0, "{a} {b}");
        // and they stay positive from any start on the page (up to 1400)
        assert!(ode_euler(2, 1400.0, 0.6, 4.0, 200).iter().all(|y| *y > 0.0 && *y < 1500.0));
    }

    #[test]
    fn euler_on_a_spring_gains_energy() {
        // each step multiplies position² + velocity² by exactly 1 + h²
        let h = 0.1;
        let s = ode_spring(h, 100);
        let energy = |i: usize| s[2 * i] * s[2 * i] + s[2 * i + 1] * s[2 * i + 1];
        for i in 0..100 { assert!(close(energy(i + 1) / energy(i), 1.0 + h * h, 1e-12)); }
        assert!(close(energy(100), (1.0 + h * h).powi(100), 1e-9));   // 2.70: the swing has grown by 64 %
    }
}
