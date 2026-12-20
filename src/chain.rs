//! The chain rule: when y depends on u and u depends on x, the rate of y against x is the product of the
//! two rates, dy/dx = dy/du · du/dx, with the outer rate read at u = g(x), not at x.
//!
//! A chain is an inner link u = g(x) feeding an outer link y = f(u). Chains are picked by number:
//!
//! 0. (3·x + 1)²: u = 3·x + 1, y = u²
//! 1. sin(x²): u = x², y = sin u
//! 2. √(1 + x²): u = 1 + x², y = √u
//! 3. 1 ÷ (1 + x²): u = 1 + x², y = 1 ÷ u
//! 4. a bicycle, 2.1·(3·x): u = 3·x wheel turns from x pedal turns, y = 2.1·u metres
//!
//! A nudge Δx in x becomes Δu = g(x + Δx) − g(x) in u and Δy = f(u + Δu) − f(u) in y. For any nudge
//! (Δy ÷ Δu)·(Δu ÷ Δx) = Δy ÷ Δx exactly, because the Δu cancels; as the nudge shrinks the two ratios
//! settle on f′(u) and g′(x). A third link z = h(y) multiplies in a third rate the same way.
use wasm_bindgen::prelude::*;

/// The inner link of chain `kind`: u = g(x).
#[wasm_bindgen]
pub fn chain_inner(kind: u32, x: f64) -> f64 {
    match kind {
        0 => 3.0 * x + 1.0,
        1 => x * x,
        2 | 3 => 1.0 + x * x,
        _ => 3.0 * x,
    }
}

/// The outer link of chain `kind`: y = f(u) (NaN where it has no value).
#[wasm_bindgen]
pub fn chain_outer(kind: u32, u: f64) -> f64 {
    match kind {
        0 => u * u,
        1 => u.sin(),
        2 => if u >= 0.0 { u.sqrt() } else { f64::NAN },
        3 => if u != 0.0 { 1.0 / u } else { f64::NAN },
        _ => 2.1 * u,
    }
}

/// The exact rate of the inner link at x: g′(x).
#[wasm_bindgen]
pub fn chain_inner_rate(kind: u32, x: f64) -> f64 {
    match kind {
        0 => 3.0,
        1 | 2 | 3 => 2.0 * x,
        _ => 3.0,
    }
}

/// The exact rate of the outer link at u: f′(u) (NaN where the outer link has no slope).
#[wasm_bindgen]
pub fn chain_outer_rate(kind: u32, u: f64) -> f64 {
    match kind {
        0 => 2.0 * u,
        1 => u.cos(),
        2 => if u > 0.0 { 0.5 / u.sqrt() } else { f64::NAN },
        3 => if u != 0.0 { -1.0 / (u * u) } else { f64::NAN },
        _ => 2.1,
    }
}

/// The whole chain at x: y = f(g(x)).
#[wasm_bindgen]
pub fn chain_value(kind: u32, x: f64) -> f64 {
    chain_outer(kind, chain_inner(kind, x))
}

/// The chain rule: the exact rate of y against x, f′(g(x))·g′(x), the outer rate read at u = g(x).
#[wasm_bindgen]
pub fn chain_rate(kind: u32, x: f64) -> f64 {
    chain_outer_rate(kind, chain_inner(kind, x)) * chain_inner_rate(kind, x)
}

/// The common mistake: f′(x)·g′(x), the outer rate read at x instead of at u = g(x).
#[wasm_bindgen]
pub fn chain_wrong(kind: u32, x: f64) -> f64 {
    chain_outer_rate(kind, x) * chain_inner_rate(kind, x)
}

/// A nudge Δx at x followed through both links: [Δu, Δy, Δu ÷ Δx, Δy ÷ Δu, their product, Δy ÷ Δx].
/// When Δu is exactly 0 (the inner link did not move), Δy ÷ Δu and the product are NaN: 0 ÷ 0 has no value.
#[wasm_bindgen]
pub fn chain_nudge(kind: u32, x: f64, dx: f64) -> Vec<f64> {
    let u = chain_inner(kind, x);
    let du = chain_inner(kind, x + dx) - u;
    let dy = chain_outer(kind, u + du) - chain_outer(kind, u);
    let inner = du / dx;
    let outer = if du != 0.0 { dy / du } else { f64::NAN };
    vec![du, dy, inner, outer, inner * outer, dy / dx]
}

/// A third link z = h(y), picked by number: 0. z = sin y, 1. z = y ÷ 2, 2. z = y².
#[wasm_bindgen]
pub fn chain_third(link: u32, y: f64) -> f64 {
    match link {
        0 => y.sin(),
        1 => y / 2.0,
        _ => y * y,
    }
}

/// The exact rate of the third link at y: h′(y).
#[wasm_bindgen]
pub fn chain_third_rate(link: u32, y: f64) -> f64 {
    match link {
        0 => y.cos(),
        1 => 0.5,
        _ => 2.0 * y,
    }
}

/// A nudge Δx followed through three links:
/// [Δu, Δy, Δz, Δu ÷ Δx, Δy ÷ Δu, Δz ÷ Δy, the product of the three, Δz ÷ Δx].
/// A ratio whose bottom is exactly 0 is NaN, and so is the product then.
#[wasm_bindgen]
pub fn chain_nudge3(kind: u32, link: u32, x: f64, dx: f64) -> Vec<f64> {
    let n = chain_nudge(kind, x, dx);
    let y = chain_value(kind, x);
    let dz = chain_third(link, y + n[1]) - chain_third(link, y);
    let last = if n[1] != 0.0 { dz / n[1] } else { f64::NAN };
    vec![n[0], n[1], dz, n[2], n[3], last, n[2] * n[3] * last, dz / dx]
}

/// The three exact rates at x and their product: [g′(x), f′(u), h′(y), h′(y)·f′(u)·g′(x)].
#[wasm_bindgen]
pub fn chain_rates3(kind: u32, link: u32, x: f64) -> Vec<f64> {
    let u = chain_inner(kind, x);
    let (a, b, c) = (chain_inner_rate(kind, x), chain_outer_rate(kind, u), chain_third_rate(link, chain_outer(kind, u)));
    vec![a, b, c, a * b * c]
}

/// A bicycle: a chainring with `front` teeth drives a sprocket with `rear` teeth on a wheel `round` metres
/// round. Returns [wheel turns per pedal turn, metres per pedal turn]: front ÷ rear, and that times `round`.
#[wasm_bindgen]
pub fn chain_gear(front: f64, rear: f64, round: f64) -> Vec<f64> {
    let turns = front / rear;
    vec![turns, turns * round]
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: f64, b: f64, tol: f64) -> bool { (a - b).abs() <= tol }

    #[test]
    fn the_nudge_ratios_multiply_exactly() {
        for kind in 0..5 {
            for x in [0.3, 1.0, 1.7] {
                for dx in [1.0, 0.5, 0.01] {
                    let n = chain_nudge(kind, x, dx);
                    assert!(close(n[4], n[5], 1e-9 * n[5].abs().max(1.0)), "kind {kind} x {x} dx {dx}: {n:?}");
                    assert!(close(n[2], n[0] / dx, 1e-15) && close(n[3], n[1] / n[0], 1e-15));
                }
            }
        }
    }

    #[test]
    fn small_nudges_settle_on_the_exact_rates() {
        for kind in 0..5 {
            for x in [0.4, 1.0, 1.5] {
                let n = chain_nudge(kind, x, 1e-6);
                let u = chain_inner(kind, x);
                assert!(close(n[2], chain_inner_rate(kind, x), 1e-5), "inner, kind {kind} x {x}");
                assert!(close(n[3], chain_outer_rate(kind, u), 1e-4), "outer, kind {kind} x {x}");
                assert!(close(n[5], chain_rate(kind, x), 1e-4), "chain, kind {kind} x {x}");
            }
        }
    }

    #[test]
    fn the_worked_examples() {
        // (3·x + 1)² = 9·x² + 6·x + 1, whose slope is 18·x + 6
        for x in [-1.0, 0.0, 1.0, 2.5] { assert!(close(chain_rate(0, x), 18.0 * x + 6.0, 1e-12)); }
        // at x = 1: u = 4, the rates are 3 and 8, the product 24
        assert!(close(chain_inner(0, 1.0), 4.0, 0.0) && close(chain_value(0, 1.0), 16.0, 0.0));
        assert!(close(chain_inner_rate(0, 1.0), 3.0, 0.0) && close(chain_outer_rate(0, 4.0), 8.0, 0.0) && close(chain_rate(0, 1.0), 24.0, 0.0));
        // a nudge of 0.5 there: Δu = 1.5, Δy = 5.5² − 16 = 14.25, ratios 3 and 9.5, product 28.5
        let n = chain_nudge(0, 1.0, 0.5);
        for (got, want) in n.iter().zip([1.5, 14.25, 3.0, 9.5, 28.5, 28.5]) { assert!(close(*got, want, 1e-12), "{n:?}"); }
        // sin(x²): cos(x²)·2·x; at x = 1.5 that is cos(2.25)·3 = −1.8845
        for x in [0.0, 0.7, 1.5, 2.0] { assert!(close(chain_rate(1, x), (x * x).cos() * 2.0 * x, 1e-12)); }
        assert!(close(chain_rate(1, 1.5), -1.8845, 5e-5));
        // √(1 + x²): x ÷ √(1 + x²);  1 ÷ (1 + x²): −2·x ÷ (1 + x²)²
        assert!(close(chain_rate(2, 1.0), 1.0 / 2f64.sqrt(), 1e-12));
        assert!(close(chain_rate(3, 1.0), -0.5, 1e-12));
    }

    #[test]
    fn the_outer_rate_must_be_read_at_u() {
        // (3·x + 1)² at x = 1: right 8·3 = 24, wrong 2·3 = 6
        assert!(close(chain_wrong(0, 1.0), 6.0, 0.0) && close(chain_rate(0, 1.0), 24.0, 0.0));
        // sin(x²) at x = 1.5: wrong cos(1.5)·3 = 0.2122, right −1.8845: even the sign differs
        assert!(close(chain_wrong(1, 1.5), 1.5f64.cos() * 3.0, 1e-12) && chain_wrong(1, 1.5) > 0.0 && chain_rate(1, 1.5) < 0.0);
        // √u has no slope at u = −1, so the wrong recipe cannot even be worked out there
        assert!(chain_wrong(2, -1.0).is_nan());
        // straight links have the same rate everywhere, so the place does not matter
        assert!(close(chain_wrong(4, 2.0), chain_rate(4, 2.0), 0.0));
    }

    #[test]
    fn a_nudge_that_does_not_move_u() {
        // x² at x = −0.25 with Δx = 0.5: u goes from 0.0625 to 0.0625, so Δy ÷ Δu is 0 ÷ 0
        let n = chain_nudge(1, -0.25, 0.5);
        assert!(n[0] == 0.0 && n[1] == 0.0 && n[3].is_nan() && n[4].is_nan() && n[5] == 0.0, "{n:?}");
    }

    #[test]
    fn three_links_multiply_three_rates() {
        for kind in 0..5 {
            for link in 0..3 {
                let x = 0.8;
                let n = chain_nudge3(kind, link, x, 0.25);
                assert!(close(n[6], n[7], 1e-9 * n[7].abs().max(1.0)), "kind {kind} link {link}: {n:?}");
                let small = chain_nudge3(kind, link, x, 1e-6);
                let r = chain_rates3(kind, link, x);
                assert!(close(r[3], r[0] * r[1] * r[2], 1e-12));
                assert!(close(small[7], r[3], 1e-3 * r[3].abs().max(1.0)), "kind {kind} link {link}: {} vs {}", small[7], r[3]);
            }
        }
        // sin((3·x + 1)²) at x = 0: u = 1, y = 1, rates 3, 2, cos 1: product 6·cos 1 = 3.2418
        assert!(close(chain_rates3(0, 0, 0.0)[3], 6.0 * 1f64.cos(), 1e-12));
    }

    #[test]
    fn bicycle_gears_multiply() {
        // 48 teeth driving 16: 3 wheel turns per pedal turn; a wheel 2.1 m round: 6.3 m per pedal turn
        let g = chain_gear(48.0, 16.0, 2.1);
        assert!(close(g[0], 3.0, 1e-15) && close(g[1], 6.3, 1e-12));
        // the bicycle chain in the list is that gear: 2.1·(3·x)
        assert!(close(chain_value(4, 1.0), g[1], 1e-12) && close(chain_rate(4, 0.3), g[1], 1e-12));
        // a penny-farthing has no gears: one wheel turn per pedal turn
        assert!(close(chain_gear(1.0, 1.0, 4.4)[1], 4.4, 1e-15));
    }
}
