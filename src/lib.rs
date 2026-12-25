//! Maths toys: the maths behind each visualisation on the site, in Rust, built for the browser with
//! wasm-bindgen and tested natively (`cargo test`). One module per toy.
//!
//! - `fourier`: draw a closed shape, get its Fourier series and the spinning circles that draw it.
//! - `motion`: position, velocity and acceleration over time; draw one, get the others (derivatives).
//! - `orbit`: a satellite around the Earth under gravity; orbits, escape speed, towers into space.
//! - `linalg`: matrices as moves of the plane, determinants, eigenvectors, the SVD, dot products.
//! - `waves`: adding waves: cancelling, beats, harmonics.
//! - `games`: guess two-thirds of the average: levels of thinking, best replies, the Nash equilibrium.
//! - `monty`: the Monty Hall game: dealing games, the host's move, many games at once, the exact chances.
//! - `pythagoras`: a² + b² = c², proved by sliding four triangles and by Bhāskara's "Behold!" pieces.
//! - `riemann`: the area under a curve from thin rectangles: left, right, middle and trapezoid sums.
//! - `mesh`: curved surfaces drawn with flat triangles (polygon meshes), and Archimedes' polygons round a circle.
//! - `taylor`: Taylor series: a curve near one point rebuilt from its derivatives there.
//! - `golden`: the golden ratio: Fibonacci numbers, Vogel's sunflower, continued fractions, the Fibonacci matrix.
//! - `lstsq`: least squares: the line whose squared misses add up least, the normal equations, the pseudoinverse.
//! - `descent`: gradients and gradient descent: steepest uphill, steps downhill, learning rates, fitting a line.
//! - `attention`: attention in transformers: dot-product scores, softmax weights, weighted averages, Q·Kᵀ.
//! - `bayes`: Bayes' theorem: how a positive test changes the chance of being ill, counted in people.
//! - `galton`: the bell curve: Galton boards, Pascal's triangle, adding random nudges (the central limit theorem).
//! - `averages`: mean, median and mode: the balance point, the middle one, the most common, and why they disagree.
//! - `spread`: standard deviation: distances to the mean, squared into squares; the variance and its side.
//! - `sampling`: polls: random samples, how much their share wobbles (√(p·(1 − p) ÷ n)) and the margin of error.
//! - `hypothesis`: hypothesis tests and p-values: is a coin fair? Tail areas, the 5 % line, power, many tests.
//! - `correlation`: correlation: rectangles from the averages, covariance, r between −1 and 1, Anscombe's quartet.
//! - `regression`: regression to the mean: skill + luck, the best fall back, Galton's heights.
//! - `simpson`: Simpson's paradox: a treatment ahead in every group but behind overall, weighted averages.
//! - `topology`: rubber sheets with holes, V − E + F (the Euler characteristic) and what cutting changes.
//! - `limits`: limits: values closing in on a number, tolerance bands and the windows that answer them, Zeno's walk.
//! - `chain`: the chain rule: a nudge through linked things, the rates multiplying, the outer rate read at u = g(x).
//! - `ftc`: the fundamental theorem of calculus: the area so far, the squeezed sliver, F(b) − F(a).
//! - `growth`: e and exponential growth: compounding n times a year, (1 + 1 ÷ n)ⁿ → e, slope = height, doubling times.
//! - `diffeq`: differential equations: a rule for the rate of change, slope fields, Euler's steps, equilibria.
//! - `circuits`: electricity: Ohm's law, R = ρ·l ÷ A, series and parallel resistors, power, Joule heating, kWh.
pub mod fourier;
pub mod motion;
pub mod orbit;
pub mod linalg;
pub mod waves;
pub mod games;
pub mod monty;
pub mod brachistochrone;
pub mod chaos;
pub mod threebody;
pub mod topology;
pub mod tesseract;
pub mod slits;
pub mod riemann;
pub mod mesh;
pub mod taylor;
pub mod pythagoras;
pub mod golden;
pub mod lstsq;
pub mod descent;
pub mod attention;
pub mod bayes;
pub mod galton;
pub mod averages;
pub mod spread;
pub mod sampling;
pub mod hypothesis;
pub mod correlation;
pub mod regression;
pub mod simpson;
pub mod limits;
pub mod chain;
pub mod ftc;
pub mod growth;
pub mod diffeq;
pub mod circuits;
