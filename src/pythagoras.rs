//! Pythagoras' theorem: a² + b² = c² for a right-angled triangle with short sides a, b and long side c, and two
//! proofs by moving pieces, with y pointing up.
//!
//! Sliding four triangles: a square of side s = a + b holds four copies of the triangle. With one in each corner
//! the uncovered part is a tilted square of side c; slid into two a × b rectangles, it is a square a × a and a
//! square b × b. Same square, same triangles, so the uncovered areas are equal.
//!
//! Bhāskara's "Behold!": with p = min(a, b) and q = max(a, b), the square b × b next to the square a × a (the
//! "chair", area a² + b²) is cut into four triangles and a small square (q − p) × (q − p). Swinging two of the
//! triangles a quarter turn about a corner turns the chair into one square of side c.
use wasm_bindgen::prelude::*;

type P = [f64; 2];
fn lerp(p: P, q: P, u: f64) -> P { [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u] }
fn ease(u: f64) -> f64 { let u = u.clamp(0.0, 1.0); u * u * (3.0 - 2.0 * u) }
// the triangle with its right angle at r, leg a pointing at angle phi and leg b a quarter turn further on
fn triangle(r: P, phi: f64, a: f64, b: f64) -> [P; 3] {
    let (c, s) = (phi.cos(), phi.sin());
    [r, [r[0] + a * c, r[1] + a * s], [r[0] - b * s, r[1] + b * c]]
}
// turn point p by angle th about centre o
fn turn(p: P, o: P, th: f64) -> P {
    let (c, s) = (th.cos(), th.sin());
    let (x, y) = (p[0] - o[0], p[1] - o[1]);
    [o[0] + c * x - s * y, o[1] + s * x + c * y]
}

/// The four triangles inside the square of side a + b, t = 0 with one in each corner (a tilted square c × c left
/// uncovered), t = 1 slid into two a × b rectangles (squares a × a and b × b left uncovered). The triangles move
/// one after another. Three corners (x, y) per triangle, 24 numbers.
#[wasm_bindgen]
pub fn slide_pieces(a: f64, b: f64, t: f64) -> Vec<f64> {
    let s = a + b;
    let q = std::f64::consts::FRAC_PI_2;
    // where each triangle's right angle starts and ends, and which way its leg a points (it never turns)
    let moves: [(P, P, f64); 4] = [([0.0, 0.0], [0.0, a], 0.0), ([s, 0.0], [s, 0.0], q), ([s, s], [a, s], 2.0 * q), ([0.0, s], [a, a], 3.0 * q)];
    let mut out = Vec::with_capacity(24);
    for (i, (r0, r1, phi)) in moves.iter().enumerate() {
        let u = ease(t * 1.6 - 0.2 * i as f64);
        for p in triangle(lerp(*r0, *r1, u), *phi, a, b) { out.extend(p); }
    }
    out
}

/// Bhāskara's pieces: t = 0 the chair (square q × q with square p × p beside it), t = 1 the square of side c.
/// Two triangles (L, R) swing a quarter turn; two triangles (T, U) and the small square stay put.
/// L, R, T, U as three corners each, then the small square's four corners: 32 numbers.
#[wasm_bindgen]
pub fn bhaskara_pieces(a: f64, b: f64, t: f64) -> Vec<f64> {
    let (p, q) = (a.min(b), a.max(b));
    let th = ease(t) * std::f64::consts::FRAC_PI_2;
    let (pl, pr) = ([0.0, q], [p + q, p]);   // the corners L and R swing about
    let l = [[0.0, 0.0], [p, 0.0], [0.0, q]].map(|v| turn(v, pl, th));
    let r = [[p, 0.0], [p + q, 0.0], [p + q, p]].map(|v| turn(v, pr, -th));
    let tt = [[0.0, q], [p, q], [p, 0.0]];
    let u = [[p, 0.0], [p + q, p], [p, p]];
    let sq = [[p, p], [q, p], [q, q], [p, q]];
    let mut out = Vec::with_capacity(32);
    for piece in [&l[..], &r[..], &tt[..], &u[..], &sq[..]] { for v in piece { out.extend(v); } }
    out
}

/// The area of a polygon given as x, y, x, y, … (the shoelace formula; positive when anticlockwise).
#[wasm_bindgen]
pub fn polygon_area(pts: Vec<f64>) -> f64 {
    let n = pts.len() / 2;
    (0..n).map(|i| { let j = (i + 1) % n; pts[2 * i] * pts[2 * j + 1] - pts[2 * j] * pts[2 * i + 1] }).sum::<f64>() / 2.0
}

/// The long side of a triangle with sides a and b meeting at angle gamma (radians): the cosine rule,
/// c² = a² + b² − 2·a·b·cos(gamma), which is Pythagoras when gamma is a right angle.
#[wasm_bindgen]
pub fn third_side(a: f64, b: f64, gamma: f64) -> f64 { (a * a + b * b - 2.0 * a * b * gamma.cos()).max(0.0).sqrt() }

/// The area of the square on a side of length s: s².
#[wasm_bindgen]
pub fn pyth_square(s: f64) -> f64 { s * s }

/// The long side of a right-angled triangle with short sides a and b: c = √(a² + b²).
#[wasm_bindgen]
pub fn pyth_long_side(a: f64, b: f64) -> f64 { (a * a + b * b).sqrt() }

/// The other short side of a right-angled triangle with long side c and one short side a: b = √(c² − a²)
/// (0 if a is not shorter than c).
#[wasm_bindgen]
pub fn pyth_short_side(c: f64, a: f64) -> f64 { (c * c - a * a).max(0.0).sqrt() }

/// The straight-line distance between the points (x1, y1) and (x2, y2): the long side of the right-angled
/// triangle whose short sides are the distance across and the distance up.
#[wasm_bindgen]
pub fn pyth_distance(x1: f64, y1: f64, x2: f64, y2: f64) -> f64 { pyth_long_side(x2 - x1, y2 - y1) }

/// Whole-number right-angled triangles with no common factor and long side at most max_c, smallest first:
/// a, b, c, a, b, c, … (Euclid's recipe: a = m² − n², b = 2·m·n, c = m² + n²).
#[wasm_bindgen]
pub fn triples(max_c: u32) -> Vec<u32> {
    fn gcd(a: u32, b: u32) -> u32 { if b == 0 { a } else { gcd(b, a % b) } }
    let mut v = vec![];
    let mut m = 2;
    while m * m + 1 <= max_c {
        for n in 1..m {
            let c = m * m + n * n;
            if c > max_c || (m - n) % 2 == 0 || gcd(m, n) != 1 { continue; }
            let (x, y) = (m * m - n * n, 2 * m * n);
            v.push([x.min(y), x.max(y), c]);
        }
        m += 1;
    }
    v.sort_by_key(|t| (t[2], t[0]));
    v.into_iter().flatten().collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pieces(v: &[f64], sizes: &[usize]) -> Vec<Vec<f64>> {
        let mut out = vec![]; let mut i = 0;
        for &n in sizes { out.push(v[i..i + 2 * n].to_vec()); i += 2 * n; }
        out
    }
    fn close(a: f64, b: f64) -> bool { (a - b).abs() < 1e-9 }

    #[test]
    fn sliding_triangles_leave_c_squared_then_a_squared_plus_b_squared() {
        for (a, b) in [(3.0, 4.0), (1.0, 7.5), (2.5, 2.5), (6.0, 1.5)] {
            let s = a + b;
            for t in [0.0, 1.0] {
                let tri = pieces(&slide_pieces(a, b, t), &[3, 3, 3, 3]);
                for p in &tri {
                    assert!(close(polygon_area(p.clone()).abs(), a * b / 2.0));
                    for k in 0..3 { assert!(p[2 * k] > -1e-9 && p[2 * k] < s + 1e-9 && p[2 * k + 1] > -1e-9 && p[2 * k + 1] < s + 1e-9); }
                }
            }
            // t = 0: the uncovered middle has corners (a, 0), (s, a), (b, s), (0, b): a square of side c
            let hole = vec![a, 0.0, s, a, b, s, 0.0, b];
            let c2 = a * a + b * b;
            assert!(close(polygon_area(hole.clone()), c2));
            for k in 0..4 { let j = (k + 1) % 4; assert!(close((hole[2 * j] - hole[2 * k]).powi(2) + (hole[2 * j + 1] - hole[2 * k + 1]).powi(2), c2)); }
            // t = 1: two triangles fill the rectangle [0, a] × [a, s], two fill [a, s] × [0, a]
            let tri = pieces(&slide_pieces(a, b, 1.0), &[3, 3, 3, 3]);
            let inside = |p: &Vec<f64>, x0: f64, x1: f64, y0: f64, y1: f64| (0..3).all(|k| p[2 * k] > x0 - 1e-9 && p[2 * k] < x1 + 1e-9 && p[2 * k + 1] > y0 - 1e-9 && p[2 * k + 1] < y1 + 1e-9);
            assert!(inside(&tri[0], 0.0, a, a, s) && inside(&tri[2], 0.0, a, a, s));
            assert!(inside(&tri[1], a, s, 0.0, a) && inside(&tri[3], a, s, 0.0, a));
        }
    }

    #[test]
    fn bhaskara_turns_the_chair_into_the_c_square() {
        for (a, b) in [(3.0, 4.0), (5.0, 12.0), (2.0, 2.0), (7.0, 2.0)] {
            let (p, q) = (f64::min(a, b), f64::max(a, b));
            let c = (a * a + b * b).sqrt();
            for t in [0.0, 0.37, 1.0] {
                let ps = pieces(&bhaskara_pieces(a, b, t), &[3, 3, 3, 3, 4]);
                let total: f64 = ps.iter().map(|v| polygon_area(v.clone()).abs()).sum();
                assert!(close(total, a * a + b * b), "areas never change");
            }
            // t = 0: inside the chair (x ≤ q, y ≤ q) or (q ≤ x ≤ p + q, y ≤ p)
            for v in pieces(&bhaskara_pieces(a, b, 0.0), &[3, 3, 3, 3, 4]) {
                for k in 0..v.len() / 2 {
                    let (x, y) = (v[2 * k], v[2 * k + 1]);
                    assert!(y > -1e-9 && ((x > -1e-9 && x < q + 1e-9 && y < q + 1e-9) || (x > q - 1e-9 && x < p + q + 1e-9 && y < p + 1e-9)), "({x}, {y})");
                }
            }
            // t = 1: inside the square with corners (p, 0), (p + q, p), (q, p + q), (0, q)
            let (ux, uy, vx, vy) = (q / c, p / c, -p / c, q / c);
            for v in pieces(&bhaskara_pieces(a, b, 1.0), &[3, 3, 3, 3, 4]) {
                for k in 0..v.len() / 2 {
                    let (x, y) = (v[2 * k] - p, v[2 * k + 1]);
                    let (s, t) = (x * ux + y * uy, x * vx + y * vy);
                    assert!(s > -1e-9 && s < c + 1e-9 && t > -1e-9 && t < c + 1e-9, "({s}, {t})");
                }
            }
        }
    }

    #[test]
    fn cosine_rule_is_pythagoras_at_a_right_angle() {
        assert!(close(third_side(3.0, 4.0, std::f64::consts::FRAC_PI_2), 5.0));
        // a wider angle makes the far side longer: at 120° c² = a² + b² + a·b
        assert!(close(third_side(3.0, 4.0, 2.0 * std::f64::consts::PI / 3.0).powi(2), 9.0 + 16.0 + 12.0));
        assert!(close(third_side(3.0, 3.0, std::f64::consts::PI / 3.0), 3.0));
    }

    #[test]
    fn missing_sides_and_distances() {
        assert!(close(pyth_square(8.0), 64.0));
        assert!(close(pyth_long_side(8.0, 15.0), 17.0));
        assert!(close(pyth_short_side(17.0, 8.0), 15.0));
        assert!(close(pyth_short_side(10.0, 4.0).powi(2), 84.0));
        assert!(close(pyth_short_side(3.0, 5.0), 0.0));
        assert!(close(pyth_distance(2.0, 1.0, 7.0, 4.0).powi(2), 34.0));
        assert!(close(pyth_distance(7.0, 4.0, 2.0, 1.0), pyth_distance(2.0, 1.0, 7.0, 4.0)));
        // the long side found, then one short side taken back out of it
        for (a, b) in [(3.0, 4.0), (1.0, 8.0), (2.5, 6.0)] { assert!(close(pyth_short_side(pyth_long_side(a, b), a), b)); }
    }

    #[test]
    fn whole_number_triangles() {
        let t = triples(100);
        assert_eq!(&t[..12], &[3, 4, 5, 5, 12, 13, 8, 15, 17, 7, 24, 25]);
        assert_eq!(t.len() / 3, 16, "16 with long side up to 100");
        for k in t.chunks(3) { assert_eq!(k[0] * k[0] + k[1] * k[1], k[2] * k[2]); }
    }
}
