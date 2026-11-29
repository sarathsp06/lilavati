//! The golden ratio φ = (1 + √5) ÷ 2 = 1.618…, the number with φ·φ = φ + 1.
//!
//! - Fibonacci numbers 1, 1, 2, 3, 5, 8, …, each the sum of the two before; their neighbouring ratios close in
//!   on φ from either side, and the squares of those sides tile a growing rectangle.
//! - A sunflower head after Vogel (1979): seed k sits at angle k × turn and radius √k, so every seed gets the
//!   same area. With the golden angle 360° ÷ φ² = 137.507…° the seeds pack evenly; the spirals you see join
//!   seeds k and k + m, where m is a Fibonacci number.
//! - Continued fractions and their convergents: φ = 1 + 1/(1 + 1/(1 + …)), the worst number to approximate.
//! - The matrix [[1, 1], [1, 0]]: its n-th power holds F(n + 1), F(n) and F(n − 1); squaring it again and
//!   again reaches the 100th Fibonacci number in a handful of steps.
use wasm_bindgen::prelude::*;

/// φ = (1 + √5) ÷ 2.
#[wasm_bindgen]
pub fn phi() -> f64 { (1.0 + 5f64.sqrt()) / 2.0 }

/// The golden angle in degrees: 360° ÷ φ² = 137.5077…°, the smaller part of a full turn cut in the golden ratio.
#[wasm_bindgen]
pub fn golden_angle() -> f64 { 360.0 / (phi() * phi()) }

/// The Fibonacci numbers F(1) … F(n), starting 1, 1, 2, 3, 5.
#[wasm_bindgen]
pub fn fibs(n: u32) -> Vec<f64> {
    let mut v = Vec::with_capacity(n as usize);
    let (mut a, mut b) = (1.0f64, 1.0f64);
    for _ in 0..n { v.push(a); let c = a + b; a = b; b = c; }
    v
}

/// The ratios F(k + 1) ÷ F(k) for k = 1 … n: 1, 2, 1.5, 1.667, 1.6, 1.625, …, closing in on φ from either side.
#[wasm_bindgen]
pub fn fib_ratios(n: u32) -> Vec<f64> {
    let f = fibs(n + 1);
    (0..n as usize).map(|k| f[k + 1] / f[k]).collect()
}

/// The Fibonacci squares, laid out as the growing rectangle: for each of the first n numbers, [x, y, side]
/// with y pointing up. Square k + 1 goes on the right, top, left, bottom of the rectangle so far, in turn.
#[wasm_bindgen]
pub fn fib_squares(n: u32) -> Vec<f64> {
    let f = fibs(n);
    let mut out = Vec::with_capacity(3 * n as usize);
    // the bounding rectangle so far: left, bottom, right, top
    let (mut l, mut b, mut r, mut t) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    for (k, &s) in f.iter().enumerate() {
        let (x, y) = if k == 0 { (0.0, 0.0) } else {
            match k % 4 { 1 => (r, b), 2 => (r - s, t), 3 => (l - s, t - s), _ => (l, b - s) }
        };
        out.extend_from_slice(&[x, y, s]);
        if k == 0 { l = 0.0; b = 0.0; r = s; t = s; } else { l = l.min(x); b = b.min(y); r = r.max(x + s); t = t.max(y + s); }
    }
    out
}

/// Vogel's sunflower: n seeds, seed k (from 1) at angle k × turn degrees and radius √(k ÷ n), so the head
/// has radius 1. Returned as [x₁, y₁, x₂, y₂, …].
#[wasm_bindgen]
pub fn sunflower(n: u32, turn: f64) -> Vec<f64> {
    let mut v = Vec::with_capacity(2 * n as usize);
    for k in 1..=n {
        let (a, r) = ((k as f64 * turn).to_radians(), (k as f64 / n as f64).sqrt());
        v.push(r * a.cos()); v.push(r * a.sin());
    }
    v
}

fn nearest(p: &[f64], i: usize) -> (usize, f64) {
    let (mut best, mut bd) = (usize::MAX, f64::INFINITY);
    for j in 0..p.len() / 2 {
        if j == i { continue; }
        let d = (p[2 * i] - p[2 * j]).powi(2) + (p[2 * i + 1] - p[2 * j + 1]).powi(2);
        if d < bd { bd = d; best = j; }
    }
    (best, bd.sqrt())
}

/// How evenly the seeds are packed, from 0 to 1: the average distance from a seed to its nearest neighbour,
/// divided by what it would be if the seeds sat on a perfect honeycomb filling the same disc. The middle
/// tenth of the head (where every pattern is crowded) is left out.
#[wasm_bindgen]
pub fn evenness(n: u32, turn: f64) -> f64 {
    if n < 20 { return 0.0; }
    let p = sunflower(n, turn);
    let from = (n / 10) as usize;
    let (mut s, mut c) = (0.0, 0.0);
    for i in from..n as usize { s += nearest(&p, i).1; c += 1.0; }
    // a honeycomb with n points in a disc of area π: each point has π ÷ n = (√3 ÷ 2)·d²
    let hex = (2.0 * std::f64::consts::PI / (3f64.sqrt() * n as f64)).sqrt();
    (s / c / hex).min(1.0)
}

/// The two spiral families a reader sees at the rim of the head: for the outer fifth of the seeds, the gap in
/// seed number to each seed's nearest and second-nearest inner neighbour, the two most common gaps first.
/// Seeds k, k + m, k + 2m, … lie on one spiral, so a gap of m means m spirals. Returns [m₁, m₂, share₁, share₂],
/// the shares being how many of the outer seeds use that gap (0 to 1).
#[wasm_bindgen]
pub fn spiral_counts(n: u32, turn: f64) -> Vec<f64> {
    let p = sunflower(n, turn);
    let n = n as usize;
    let mut tally: Vec<(usize, usize)> = Vec::new();
    let from = n * 4 / 5;
    for i in from..n {
        // the two nearest seeds with a smaller number (inside the seed)
        let (mut b1, mut d1, mut b2, mut d2) = (usize::MAX, f64::INFINITY, usize::MAX, f64::INFINITY);
        for j in 0..i {
            let d = (p[2 * i] - p[2 * j]).powi(2) + (p[2 * i + 1] - p[2 * j + 1]).powi(2);
            if d < d1 { b2 = b1; d2 = d1; b1 = j; d1 = d; } else if d < d2 { b2 = j; d2 = d; }
        }
        for b in [b1, b2] {
            if b == usize::MAX { continue; }
            let m = i - b;
            match tally.iter_mut().find(|t| t.0 == m) { Some(t) => t.1 += 1, None => tally.push((m, 1)) }
        }
    }
    tally.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    let total = (n - from).max(1) as f64;
    // the second family must run in another direction: a gap that is a multiple of the first is the same spiral
    let a = tally.first().copied().unwrap_or((0, 0));
    let b = tally.iter().skip(1).copied().find(|t| a.0 > 0 && t.0 % a.0 != 0 && a.0 % t.0 != 0).unwrap_or((0, 0));
    let (lo, hi) = if b.0 == 0 || a.0 <= b.0 { (a, b) } else { (b, a) };
    vec![lo.0 as f64, hi.0 as f64, lo.1 as f64 / total, hi.1 as f64 / total]
}

/// The first `terms` whole numbers of the continued fraction of x: x = a₀ + 1/(a₁ + 1/(a₂ + …)).
#[wasm_bindgen]
pub fn continued_fraction(x: f64, terms: u32) -> Vec<f64> {
    let mut v = Vec::new();
    let mut y = x;
    for _ in 0..terms {
        let a = y.floor();
        v.push(a);
        let f = y - a;
        if f < 1e-9 { break; }
        y = 1.0 / f;
        if y > 1e9 { break; }
    }
    v
}

/// The convergents p/q of a continued fraction [a₀; a₁, a₂, …], as [p₀, q₀, p₁, q₁, …]: the best fractions
/// with denominators up to that size.
#[wasm_bindgen]
pub fn convergents(cf: Vec<f64>) -> Vec<f64> {
    let (mut p0, mut q0, mut p1, mut q1) = (1.0, 0.0, 0.0, 1.0);
    let mut v = Vec::with_capacity(2 * cf.len());
    for a in cf {
        let (p, q) = (a * p0 + p1, a * q0 + q1);
        v.push(p); v.push(q);
        p1 = p0; q1 = q0; p0 = p; q0 = q;
    }
    v
}

/// The sorted angles (degrees, 0 to 360) where n seeds land when each turns `turn` degrees from the last:
/// the directions round the stem, seen from above.
#[wasm_bindgen]
pub fn directions(n: u32, turn: f64) -> Vec<f64> {
    let mut v: Vec<f64> = (0..n).map(|k| (k as f64 * turn).rem_euclid(360.0)).collect();
    v.sort_by(|a, b| a.partial_cmp(b).unwrap());
    v
}

/// The smallest and largest gap (degrees) between those directions; a gap of 0 means two seeds lie in line.
#[wasm_bindgen]
pub fn direction_gaps(n: u32, turn: f64) -> Vec<f64> {
    let d = directions(n, turn);
    if d.len() < 2 { return vec![360.0, 360.0]; }
    let mut lo = f64::INFINITY; let mut hi: f64 = 0.0;
    for i in 0..d.len() {
        let g = if i + 1 < d.len() { d[i + 1] - d[i] } else { d[0] + 360.0 - d[i] };
        lo = lo.min(g); hi = hi.max(g);
    }
    vec![if lo < 1e-7 { 0.0 } else { lo }, hi]
}

type M = [u128; 4];
fn mul(a: M, b: M) -> M {
    [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]]
}

/// The n-th Fibonacci number exactly, as text (F(1) = F(2) = 1; up to F(186), the largest that fits).
#[wasm_bindgen]
pub fn fib_text(n: u32) -> String {
    if n == 0 { return "0".into(); }
    let n = n.min(186);
    let (mut a, mut b) = (0u128, 1u128);
    for _ in 0..n { let c = a + b; a = b; b = c; }
    a.to_string()
}

/// Repeated squaring of [[1, 1], [1, 0]] to reach its n-th power: one line per square M¹, M², M⁴, M⁸, …
/// up to n, each "power|top-left|top-right|bottom-right", then "use|…" with the powers whose sum is n, and
/// "result|F(n+1)|F(n)|F(n−1)". Lines are joined with ';'. n is kept at most 185.
#[wasm_bindgen]
pub fn fib_matrix_steps(n: u32) -> String {
    let n = n.clamp(1, 185);
    let mut lines = Vec::new();
    let mut sq: M = [1, 1, 1, 0];
    let mut p = 1u32;
    let mut acc: M = [1, 0, 0, 1];
    let mut used = Vec::new();
    loop {
        lines.push(format!("{}|{}|{}|{}", p, sq[0], sq[1], sq[3]));
        if n & p != 0 { acc = mul(acc, sq); used.push(p.to_string()); }
        if p > n / 2 || p >= 128 { break; }
        sq = mul(sq, sq); p *= 2;
    }
    lines.push(format!("use|{}", used.join("|")));
    lines.push(format!("result|{}|{}|{}", acc[0], acc[1], acc[3]));
    lines.join(";")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn phi_squared_is_phi_plus_one() {
        let p = phi();
        assert!((p * p - (p + 1.0)).abs() < 1e-12);
        assert!((1.0 / p - (p - 1.0)).abs() < 1e-12);
        assert!((golden_angle() - 137.50776405).abs() < 1e-6);
    }

    #[test]
    fn fibonacci_and_ratios() {
        assert_eq!(fibs(10), vec![1., 1., 2., 3., 5., 8., 13., 21., 34., 55.]);
        let r = fib_ratios(12);
        assert_eq!(&r[..4], &[1.0, 2.0, 1.5, 5.0 / 3.0]);
        // either side of φ in turn, each closer than the last
        for k in 1..r.len() {
            assert!((r[k] - phi()) * (r[k - 1] - phi()) < 0.0);
            assert!((r[k] - phi()).abs() < (r[k - 1] - phi()).abs());
        }
        assert_eq!(fib_text(100), "354224848179261915075");
        assert_eq!(fib_text(12), "144");
    }

    #[test]
    fn squares_tile_a_rectangle() {
        let s = fib_squares(8);
        let (mut l, mut b, mut r, mut t, mut area) = (f64::MAX, f64::MAX, f64::MIN, f64::MIN, 0.0);
        for q in s.chunks(3) { l = l.min(q[0]); b = b.min(q[1]); r = r.max(q[0] + q[2]); t = t.max(q[1] + q[2]); area += q[2] * q[2]; }
        // 1² + 1² + … + 21² = 21 × 34, and the squares fill a 21 by 34 rectangle exactly
        let (w, h) = (r - l, t - b);
        assert_eq!((w.min(h), w.max(h)), (21.0, 34.0));
        assert_eq!(area, 21.0 * 34.0);
    }

    #[test]
    fn continued_fraction_of_phi_is_all_ones() {
        let cf = continued_fraction(phi(), 15);
        assert!(cf.iter().all(|&a| a == 1.0));
        let c = convergents(vec![1.0; 8]);
        // the convergents are ratios of neighbouring Fibonacci numbers: 1/1, 2/1, 3/2, 5/3, …
        assert_eq!(&c[..8], &[1., 1., 2., 1., 3., 2., 5., 3.]);
        assert_eq!(continued_fraction(std::f64::consts::PI, 4), vec![3., 7., 15., 1.]);
        assert_eq!(convergents(vec![3., 7.]), vec![3., 1., 22., 7.]);
    }

    #[test]
    fn golden_angle_gives_fibonacci_spirals() {
        let g = golden_angle();
        let c = spiral_counts(1000, g);
        // at the rim of 1,000 seeds the neighbours are 21, 34 or 55 seeds apart
        assert!([21.0, 34.0, 55.0].contains(&c[0]) && [34.0, 55.0, 89.0].contains(&c[1]), "{:?}", c);
        let c = spiral_counts(200, g);
        assert!([8.0, 13.0, 21.0].contains(&c[0]) && [13.0, 21.0, 34.0].contains(&c[1]), "{:?}", c);
    }

    #[test]
    fn golden_angle_packs_best() {
        let g = golden_angle();
        let e = evenness(600, g);
        assert!(e > 0.75, "{e}");
        // 2/5 of a turn: five straight arms with wide gaps
        assert!(evenness(600, 144.0) < 0.5 * e);
        // 2/5 of a turn makes 5 straight arms and nothing else; 99.5° (the Lucas angle) gives 47 and 76
        assert_eq!(spiral_counts(500, 144.0)[..2], [5.0, 0.0]);
        assert_eq!(spiral_counts(500, 99.5)[..2], [47.0, 76.0]);
        assert!(evenness(600, 137.0) < e);
        assert!(evenness(600, 138.0) < e);
        // 2/5 of a turn: the sixth seed sits on top of the first direction
        assert_eq!(direction_gaps(6, 144.0)[0], 0.0);
        // the golden turn never repeats a direction, and its gaps come in at most three sizes
        let gg = direction_gaps(50, g);
        assert!(gg[0] > 1.0 && gg[1] / gg[0] < 2.7, "{:?}", gg);
    }

    #[test]
    fn matrix_powers_step_fibonacci() {
        let s = fib_matrix_steps(100);
        let lines: Vec<&str> = s.split(';').collect();
        assert_eq!(lines[0], "1|1|1|0");
        assert_eq!(lines[1], "2|2|1|1");
        assert_eq!(lines[2], "4|5|3|2");
        assert!(lines.contains(&"use|4|32|64"));
        assert_eq!(*lines.last().unwrap(), "result|573147844013817084101|354224848179261915075|218922995834555169026");
    }
}
