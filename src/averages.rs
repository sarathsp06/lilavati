//! Mean, median and mode: three ways to say where the middle of a list of numbers is, and why they disagree.
//!
//! The page's main picture is the pay of everyone in a small company, as dots on a seesaw: the mean is the
//! point where the seesaw balances, the median the middle person when everyone lines up, the mode the
//! tallest stack. Add a boss on a huge salary and the mean runs away while the median barely moves.
//!
//! - `avg_summary`: count, total, mean, median (and the middle one or two values), the distances to the left
//!   and right of the mean (always equal: the balance), and how many values sit below the mean.
//! - `avg_sorted`: the values lined up from smallest to largest.
//! - `avg_modes`: the most common value or values and how often they occur.
//! - `avg_level`: how to share bars out equally: which bar gives how much to which, for the levelling picture.
//! - `avg_add_shift`: how far the mean moves when one more value joins: (new − mean) ÷ (n + 1).
//! - `avg_grouped_below`: the share of a grouped table (brackets and their shares) below a value, read from
//!   the brackets as if each one were spread evenly; used for the half-and-half split at the median.
use wasm_bindgen::prelude::*;

/// keep only real numbers
fn clean(xs: &[f64]) -> Vec<f64> { xs.iter().copied().filter(|v| v.is_finite()).collect() }

fn sorted(xs: &[f64]) -> Vec<f64> {
    let mut v = clean(xs);
    v.sort_by(|a, b| a.partial_cmp(b).unwrap());
    v
}

fn mean_of(v: &[f64]) -> f64 { if v.is_empty() { f64::NAN } else { v.iter().sum::<f64>() / v.len() as f64 } }

/// The values from smallest to largest (anything that is not a number is left out).
#[wasm_bindgen]
pub fn avg_sorted(xs: &[f64]) -> Vec<f64> { sorted(xs) }

/// [n, total, mean, median, lower middle, upper middle, total distance left of the mean, total distance right of
/// the mean, how many values are below the mean]. With an odd n the two middles are the same value; with an even
/// n the median is halfway between them. An empty list gives n = 0 and NaN for the rest.
#[wasm_bindgen]
pub fn avg_summary(xs: &[f64]) -> Vec<f64> {
    let v = sorted(xs);
    let n = v.len();
    if n == 0 { return vec![0.0, 0.0, f64::NAN, f64::NAN, f64::NAN, f64::NAN, 0.0, 0.0, 0.0]; }
    let total: f64 = v.iter().sum();
    let mean = total / n as f64;
    let (lo, hi) = if n % 2 == 1 { (v[n / 2], v[n / 2]) } else { (v[n / 2 - 1], v[n / 2]) };
    let left: f64 = v.iter().filter(|&&x| x < mean).map(|x| mean - x).sum();
    let right: f64 = v.iter().filter(|&&x| x > mean).map(|x| x - mean).sum();
    let below = v.iter().filter(|&&x| x < mean - 1e-9).count();
    vec![n as f64, total, mean, (lo + hi) / 2.0, lo, hi, left, right, below as f64]
}

/// [how often the most common value occurs, then each value that occurs that often, smallest first].
/// Values closer than `tol` count as the same. When every value occurs once, every value is returned with
/// count 1: the page then says there is no mode.
#[wasm_bindgen]
pub fn avg_modes(xs: &[f64], tol: f64) -> Vec<f64> {
    let v = sorted(xs);
    let tol = if tol.is_finite() && tol >= 0.0 { tol } else { 0.0 };
    let mut groups: Vec<(f64, usize)> = Vec::new();
    for x in v {
        match groups.last_mut() {
            Some((g, c)) if (x - *g).abs() <= tol => *c += 1,
            _ => groups.push((x, 1)),
        }
    }
    let best = groups.iter().map(|g| g.1).max().unwrap_or(0);
    let mut out = vec![best as f64];
    out.extend(groups.iter().filter(|g| g.1 == best).map(|g| g.0));
    out
}

/// Share the bars out equally. Each bar above the mean gives its part above the mean, from the top down, to the
/// bars below the mean, filling each from the bottom of its gap up, in order from left to right. Returns pieces of
/// five numbers: [from bar, to bar, amount, bottom of the piece on the giving bar, bottom of the piece on the
/// receiving bar]. Laid back on the bars, the pieces make every bar exactly the mean.
#[wasm_bindgen]
pub fn avg_level(xs: &[f64]) -> Vec<f64> {
    let v: Vec<f64> = xs.iter().map(|&x| if x.is_finite() { x } else { 0.0 }).collect();
    let m = mean_of(&v);
    let mut out = Vec::new();
    if !m.is_finite() { return out; }
    // what each giver still has above the mean (taken from the top down) and each taker still lacks
    let mut give: Vec<(usize, f64)> = v.iter().enumerate().filter(|(_, &x)| x > m + 1e-12).map(|(i, &x)| (i, x - m)).collect();
    let mut take: Vec<(usize, f64)> = v.iter().enumerate().filter(|(_, &x)| x < m - 1e-12).map(|(i, &x)| (i, m - x)).collect();
    let (mut gi, mut ti) = (0, 0);
    while gi < give.len() && ti < take.len() {
        let (g, have) = give[gi];
        let (t, need) = take[ti];
        let a = have.min(need);
        // the giver's piece sits just under what it has left above the mean; the taker's fills from its top up
        let from_bottom = m + have - a;
        let to_bottom = m - need;
        out.extend_from_slice(&[g as f64, t as f64, a, from_bottom, to_bottom]);
        give[gi].1 -= a;
        take[ti].1 -= a;
        if give[gi].1 <= 1e-12 { gi += 1; }
        if take[ti].1 <= 1e-12 { ti += 1; }
    }
    out
}

/// How far the mean of n values moves when one more value, `new`, joins them: (new − mean) ÷ (n + 1).
/// The new value's distance from the old mean is shared out among everyone, now n + 1 people.
#[wasm_bindgen]
pub fn avg_add_shift(mean: f64, n: u32, new: f64) -> f64 { (new - mean) / (n as f64 + 1.0) }

/// A grouped table: `edges` has one more entry than `shares` (bracket k runs from edges[k] to edges[k + 1]).
/// The share of the whole that lies below x, reading each bracket as spread evenly across it.
#[wasm_bindgen]
pub fn avg_grouped_below(edges: &[f64], shares: &[f64], x: f64) -> f64 {
    let total: f64 = shares.iter().sum();
    if total <= 0.0 || edges.len() != shares.len() + 1 { return f64::NAN; }
    let mut below = 0.0;
    for (k, &s) in shares.iter().enumerate() {
        let (a, b) = (edges[k], edges[k + 1]);
        if x >= b { below += s; } else if x > a { below += s * (x - a) / (b - a); }
    }
    below / total
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, e: f64) -> bool { (a - b).abs() < e }

    #[test]
    fn five_friends_pocket_money() {
        // the page's idea figure: 2, 9, 3, 16, 5 add up to 35; 35 ÷ 5 = 7; lined up 2, 3, 5, 9, 16, the middle is 5
        let s = avg_summary(&[2.0, 9.0, 3.0, 16.0, 5.0]);
        assert_eq!(s[0], 5.0);
        assert_eq!(s[1], 35.0);
        assert_eq!(s[2], 7.0);
        assert_eq!(s[3], 5.0);
        assert_eq!((s[4], s[5]), (5.0, 5.0));
        // three of the five are below the mean
        assert_eq!(s[8], 3.0);
        assert_eq!(avg_sorted(&[2.0, 9.0, 3.0, 16.0, 5.0]), vec![2.0, 3.0, 5.0, 9.0, 16.0]);
    }

    #[test]
    fn the_mean_is_the_balance_point() {
        // distances left of 7: 5 + 4 + 2 = 11; right: 2 + 9 = 11
        let s = avg_summary(&[2.0, 9.0, 3.0, 16.0, 5.0]);
        assert!(close(s[6], 11.0, 1e-12) && close(s[7], 11.0, 1e-12));
        // any list balances, however lopsided
        let s = avg_summary(&[25.0, 30.0, 30.0, 30.0, 35.0, 40.0, 45.0, 50.0, 65.0, 250.0]);
        assert!(close(s[2], 60.0, 1e-12));
        assert!(close(s[6], s[7], 1e-9));
        assert!(close(s[7], 190.0 + 5.0, 1e-9));
    }

    #[test]
    fn even_count_takes_halfway_between_the_middle_two() {
        let s = avg_summary(&[4.0, 1.0, 3.0, 2.0]);
        assert_eq!(s[3], 2.5);
        assert_eq!((s[4], s[5]), (2.0, 3.0));
        // the page's company without its top earner: 30 and 35 in the middle
        let s = avg_summary(&[25.0, 30.0, 30.0, 30.0, 35.0, 40.0, 45.0, 50.0]);
        assert_eq!(s[3], 32.5);
    }

    #[test]
    fn the_boss_moves_the_mean_but_hardly_the_median() {
        let staff = [25.0, 30.0, 30.0, 30.0, 35.0, 40.0, 45.0, 50.0, 65.0];
        let a = avg_summary(&staff);
        assert!(close(a[2], 350.0 / 9.0, 1e-12));
        assert_eq!(a[3], 35.0);
        let mut with_boss = staff.to_vec();
        with_boss.push(250.0);
        let b = avg_summary(&with_boss);
        // mean 38.9 → 60: the boss's 211.1 above the old mean, shared by 10 people
        assert!(close(b[2] - a[2], avg_add_shift(a[2], 9, 250.0), 1e-12));
        assert!(close(avg_add_shift(a[2], 9, 250.0), (250.0 - 350.0 / 9.0) / 10.0, 1e-12));
        // the median only moves half a step, to halfway between 35 and 40
        assert_eq!(b[3], 37.5);
        // 8 of the 10 earn less than the mean
        assert_eq!(b[8], 8.0);
        // a far bigger boss: the mean keeps running, the median stays put
        with_boss[9] = 2500.0;
        let c = avg_summary(&with_boss);
        assert!(close(c[2], 285.0, 1e-9));
        assert_eq!(c[3], 37.5);
    }

    #[test]
    fn modes() {
        assert_eq!(avg_modes(&[30.0, 25.0, 30.0, 35.0, 30.0], 0.0), vec![3.0, 30.0]);
        // a tie: two modes
        assert_eq!(avg_modes(&[1.0, 2.0, 2.0, 3.0, 3.0], 0.0), vec![2.0, 2.0, 3.0]);
        // all different: every value once
        assert_eq!(avg_modes(&[4.0, 1.0, 9.0], 0.0), vec![1.0, 1.0, 4.0, 9.0]);
        // shoe sizes: 38 is the most common
        let shoes = [36.0, 37.0, 38.0, 38.0, 38.0, 39.0, 40.0, 38.0, 41.0, 37.0];
        assert_eq!(avg_modes(&shoes, 0.0), vec![4.0, 38.0]);
        // nearly equal values count as one
        assert_eq!(avg_modes(&[5.0, 5.0 + 1e-10, 6.0], 1e-6), vec![2.0, 5.0]);
        assert_eq!(avg_modes(&[], 0.0), vec![0.0]);
    }

    #[test]
    fn levelling_makes_every_bar_the_mean() {
        let xs = [2.0, 9.0, 3.0, 16.0, 5.0];
        let p = avg_level(&xs);
        assert_eq!(p.len() % 5, 0);
        let mut h = xs.to_vec();
        for q in p.chunks(5) {
            let (f, t, a) = (q[0] as usize, q[1] as usize, q[2]);
            assert!(a > 0.0);
            // the piece comes off the top of what the giver has left, and lands on top of the taker
            assert!(close(q[3] + a, h[f], 1e-12));
            assert!(close(q[4], h[t], 1e-12));
            h[f] -= a; h[t] += a;
        }
        for v in h { assert!(close(v, 7.0, 1e-12)); }
        // the amounts given add up to the distances above the mean: 2 + 9 = 11
        let moved: f64 = p.chunks(5).map(|q| q[2]).sum();
        assert!(close(moved, 11.0, 1e-12));
        // nothing to move when all are equal; a mean that is not a whole number still works
        assert!(avg_level(&[4.0, 4.0, 4.0]).is_empty());
        let q = avg_level(&[1.0, 2.0]);
        assert_eq!(q, vec![1.0, 0.0, 0.5, 1.5, 1.0]);
    }

    #[test]
    fn grouped_table_us_household_income_2024() {
        // US Census Bureau, Income in the United States: 2024 (P60-286), Table A-2, all households: shares in the
        // brackets up to $200,000 (thousands of dollars), and 16.0 % above. The median given there is $83,730.
        let edges = [0.0, 15.0, 25.0, 35.0, 50.0, 75.0, 100.0, 150.0, 200.0, 1000.0];
        let shares = [7.1, 6.4, 6.8, 9.9, 15.1, 12.0, 16.7, 10.1, 16.0];
        // the published shares add up to 100.1 % (rounding), so compare loosely
        assert!(close(avg_grouped_below(&edges, &shares, 75.0), 0.453, 1e-3));
        // about half of households are below the median read from the finer table
        let h = avg_grouped_below(&edges, &shares, 83.73);
        assert!(h > 0.49 && h < 0.5);
        assert!(close(avg_grouped_below(&edges, &shares, 200.0), 0.84, 1e-3));
        assert!(avg_grouped_below(&edges, &shares[..3], 10.0).is_nan());
    }

    #[test]
    fn empty_and_bad_input() {
        let s = avg_summary(&[]);
        assert_eq!(s[0], 0.0);
        assert!(s[2].is_nan());
        let s = avg_summary(&[f64::NAN, 4.0]);
        assert_eq!((s[0], s[2], s[3]), (1.0, 4.0, 4.0));
    }
}
