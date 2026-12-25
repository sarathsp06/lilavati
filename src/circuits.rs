//! Electricity (NCERT Class 10 Science, the chapter "Electricity"): the sums behind the lesson at
//! `web/ncert-10/science/electricity/`. Every number that page shows comes from a function here.
//!
//! - current I (amperes) is charge Q (coulombs) per time t (seconds): I = Q ÷ t
//! - potential difference V (volts) is work W (joules) per charge: V = W ÷ Q
//! - Ohm's law: V = I·R, with R the resistance in ohms
//! - a wire's resistance from its material and size: R = ρ·l ÷ A (ρ the resistivity in Ω·m, l the length in m,
//!   A the cross-section area in m²)
//! - resistors in series add: Rs = R1 + R2 + R3; in parallel their reciprocals add: 1 ÷ Rp = 1 ÷ R1 + 1 ÷ R2 + 1 ÷ R3
//! - power P = V·I = I²·R = V² ÷ R (watts); Joule's law of heating H = I²·R·t (joules)
//! - the commercial unit of energy: 1 kWh = 3.6 × 10⁶ J
use wasm_bindgen::prelude::*;

/// Ohm's law for the current: I = V ÷ R (NaN when R is not positive).
#[wasm_bindgen]
pub fn circuit_current(v: f64, r: f64) -> f64 { if r > 0.0 { v / r } else { f64::NAN } }

/// Ohm's law for the potential difference: V = I·R.
#[wasm_bindgen]
pub fn circuit_voltage(i: f64, r: f64) -> f64 { i * r }

/// Ohm's law for the resistance: R = V ÷ I (NaN when I is zero).
#[wasm_bindgen]
pub fn circuit_resistance(v: f64, i: f64) -> f64 { if i != 0.0 { v / i } else { f64::NAN } }

/// The charge that passes a point: Q = I·t, in coulombs.
#[wasm_bindgen]
pub fn circuit_charge(i: f64, t: f64) -> f64 { i * t }

/// The work done moving charge Q through a potential difference V: W = V·Q, in joules.
#[wasm_bindgen]
pub fn circuit_work(v: f64, q: f64) -> f64 { v * q }

/// Resistivity at 20 °C in Ω·m, from the textbook's table: 0 copper, 1 nichrome, 2 tungsten,
/// 3 hard rubber (the table gives 10¹³ to 10¹⁶; this is the lower end).
#[wasm_bindgen]
pub fn wire_resistivity(material: u32) -> f64 {
    match material {
        0 => 1.62e-8,
        1 => 100e-6,
        2 => 5.20e-8,
        _ => 1e13,
    }
}

/// A wire's resistance R = ρ·l ÷ A, with the length in metres and the area in square millimetres
/// (1 mm² = 10⁻⁶ m²).
#[wasm_bindgen]
pub fn wire_resistance(rho: f64, length_m: f64, area_mm2: f64) -> f64 {
    if area_mm2 > 0.0 { rho * length_m / (area_mm2 * 1e-6) } else { f64::NAN }
}

/// The slope of the straight line through the origin that best fits readings (I, V): Σ V·I ÷ Σ I².
/// For a resistor that obeys Ohm's law this is its resistance.
#[wasm_bindgen]
pub fn vi_slope(v: &[f64], i: &[f64]) -> f64 {
    let (mut num, mut den) = (0.0, 0.0);
    for (a, b) in v.iter().zip(i) { num += a * b; den += b * b; }
    if den > 0.0 { num / den } else { f64::NAN }
}

/// Resistors in series: Rs = R1 + R2 + …
#[wasm_bindgen]
pub fn series_total(r: &[f64]) -> f64 { r.iter().sum() }

/// Resistors in parallel: 1 ÷ Rp = 1 ÷ R1 + 1 ÷ R2 + …
#[wasm_bindgen]
pub fn parallel_total(r: &[f64]) -> f64 {
    let g: f64 = r.iter().filter(|x| **x > 0.0).map(|x| 1.0 / x).sum();
    if g > 0.0 { 1.0 / g } else { f64::NAN }
}

/// What an ammeter reads on a board of resistors `r` joined in series or in parallel across a battery of
/// `v` volts. `at` = 0 is the main wire next to the battery; `at` = k is beside resistor k (1, 2, …).
#[wasm_bindgen]
pub fn board_current(parallel: bool, v: f64, r: &[f64], at: u32) -> f64 {
    if parallel {
        match at as usize {
            0 => r.iter().map(|x| circuit_current(v, *x)).sum(),
            k if k <= r.len() => circuit_current(v, r[k - 1]),
            _ => f64::NAN,
        }
    } else if at as usize <= r.len() {
        circuit_current(v, series_total(r))
    } else { f64::NAN }
}

/// What a voltmeter reads on the same board. `at` = 0 is across the battery; `at` = k is across resistor k.
#[wasm_bindgen]
pub fn board_voltage(parallel: bool, v: f64, r: &[f64], at: u32) -> f64 {
    match at as usize {
        0 => v,
        k if k <= r.len() => if parallel { v } else { circuit_voltage(circuit_current(v, series_total(r)), r[k - 1]) },
        _ => f64::NAN,
    }
}

/// Electric power P = V·I, in watts.
#[wasm_bindgen]
pub fn power_vi(v: f64, i: f64) -> f64 { v * i }

/// Electric power P = I²·R, in watts.
#[wasm_bindgen]
pub fn power_i2r(i: f64, r: f64) -> f64 { i * i * r }

/// Electric power P = V² ÷ R, in watts.
#[wasm_bindgen]
pub fn power_v2r(v: f64, r: f64) -> f64 { if r > 0.0 { v * v / r } else { f64::NAN } }

/// The resistance of an appliance rated `p` watts at `v` volts: R = V² ÷ P.
#[wasm_bindgen]
pub fn rated_resistance(v: f64, p: f64) -> f64 { if p > 0.0 { v * v / p } else { f64::NAN } }

/// Joule's law of heating: H = I²·R·t, in joules.
#[wasm_bindgen]
pub fn joule_heat(i: f64, r: f64, t: f64) -> f64 { i * i * r * t }

/// Energy in kilowatt hours ("units") for `p` watts running `hours` hours.
#[wasm_bindgen]
pub fn energy_kwh(p: f64, hours: f64) -> f64 { p * hours / 1000.0 }

/// 1 kWh = 1000 W × 3600 s = 3.6 × 10⁶ J.
#[wasm_bindgen]
pub fn kwh_to_joules(kwh: f64) -> f64 { kwh * 3.6e6 }

/// The smallest fuse rating that carries `current` without melting (NaN when none of them does).
#[wasm_bindgen]
pub fn fuse_choice(current: f64, ratings: &[f64]) -> f64 {
    ratings.iter().copied().filter(|f| *f >= current).fold(f64::NAN, f64::min)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn near(a: f64, b: f64) -> bool { (a - b).abs() <= 1e-9 * b.abs().max(1.0) }

    #[test]
    fn ohms_law_three_ways() {
        assert!(near(circuit_current(6.0, 3.0), 2.0));
        assert!(near(circuit_voltage(2.0, 3.0), 6.0));
        assert!(near(circuit_resistance(6.0, 2.0), 3.0));
        assert!(circuit_current(6.0, 0.0).is_nan());
        assert!(circuit_resistance(6.0, 0.0).is_nan());
    }

    #[test]
    fn charge_and_work() {
        // 0.5 A for 10 minutes moves 300 C; moving 2 C across 12 V takes 24 J
        assert!(near(circuit_charge(0.5, 600.0), 300.0));
        assert!(near(circuit_work(12.0, 2.0), 24.0));
    }

    #[test]
    fn wire_resistance_scales_with_length_and_area() {
        let cu = wire_resistivity(0);
        let r = wire_resistance(cu, 1.0, 1.0);
        assert!(near(r, 0.0162));
        assert!(near(wire_resistance(cu, 2.0, 1.0), 2.0 * r));
        assert!(near(wire_resistance(cu, 1.0, 2.0), r / 2.0));
        assert!(wire_resistivity(1) > wire_resistivity(2) && wire_resistivity(2) > cu);
        assert!(wire_resistivity(3) > 1e20 * cu);
    }

    #[test]
    fn slope_of_readings_is_the_resistance() {
        let v = [1.5, 3.0, 4.5, 6.0];
        let i: Vec<f64> = v.iter().map(|x| x / 5.0).collect();
        assert!(near(vi_slope(&v, &i), 5.0));
        assert!(vi_slope(&[], &[]).is_nan());
    }

    #[test]
    fn series_and_parallel_totals() {
        assert!(near(series_total(&[2.0, 4.0, 6.0]), 12.0));
        assert!(near(parallel_total(&[2.0, 4.0, 6.0]), 12.0 / 11.0));
        assert!(near(parallel_total(&[5.0, 10.0, 30.0]), 3.0));
        // a parallel set is always less than its smallest branch
        assert!(parallel_total(&[2.0, 4.0, 6.0]) < 2.0);
    }

    #[test]
    fn series_shares_the_voltage() {
        let r = [2.0, 4.0, 6.0];
        for at in 0..=3 { assert!(near(board_current(false, 12.0, &r, at), 1.0)); }
        let drops: f64 = (1..=3).map(|k| board_voltage(false, 12.0, &r, k)).sum();
        assert!(near(drops, 12.0));
        assert!(near(board_voltage(false, 12.0, &r, 3), 6.0));
    }

    #[test]
    fn parallel_shares_the_current() {
        let r = [2.0, 4.0, 6.0];
        let branches: f64 = (1..=3).map(|k| board_current(true, 12.0, &r, k)).sum();
        assert!(near(board_current(true, 12.0, &r, 0), branches));
        assert!(near(branches, 11.0));
        for at in 0..=3 { assert!(near(board_voltage(true, 12.0, &r, at), 12.0)); }
        assert!(near(circuit_resistance(12.0, branches), parallel_total(&r)));
    }

    #[test]
    fn power_three_ways_agree() {
        let (v, r) = (220.0, 48.4);
        let i = circuit_current(v, r);
        assert!(near(power_vi(v, i), 1000.0));
        assert!(near(power_i2r(i, r), 1000.0));
        assert!(near(power_v2r(v, r), 1000.0));
        assert!(near(rated_resistance(220.0, 1000.0), 48.4));
    }

    #[test]
    fn heat_goes_as_current_squared() {
        assert!(near(joule_heat(4.0, 10.0, 20.0), 3200.0));
        assert!(near(joule_heat(8.0, 10.0, 20.0), 4.0 * 3200.0));
    }

    #[test]
    fn units_of_energy() {
        assert!(near(kwh_to_joules(1.0), 3.6e6));
        assert!(near(energy_kwh(400.0, 8.0 * 30.0), 96.0));
    }

    #[test]
    fn the_fuse_is_the_next_rating_up() {
        let ratings = [1.0, 2.0, 3.0, 5.0, 10.0];
        assert!(near(fuse_choice(1000.0 / 220.0, &ratings), 5.0));
        assert!(near(fuse_choice(1140.0 / 220.0, &ratings), 10.0));
        assert!(fuse_choice(12.0, &ratings).is_nan());
    }
}
