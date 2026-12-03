#!/bin/sh
# Builds and publishes the site to the Cloudflare Pages project lilavati with wrangler (needs `npx wrangler login`
# once on this machine). Usage: sh tools/deploy.sh [slug-to-check]
# build.sh redraws the link-preview pictures; home.png and orbits.png come out different every time, so the
# committed ones are kept. web/_redirects goes along as a file, so /fourier and /motion keep redirecting.
set -e
cd "$(dirname "$0")/.."
./build.sh
git checkout -- web/og/home.png web/og/orbits.png 2>/dev/null || true
cp web/og/home.png web/og/orbits.png dist/site/og/
cp web/_redirects dist/site/_redirects
npx --yes wrangler@latest pages deploy dist/site --project-name lilavati --branch main --commit-dirty=true
# the edge can serve the old files for a few seconds; wait for the new page, then check the redirects
URL=https://lilavati.pages.dev/${1:+$1/}
for i in $(seq 1 30); do [ "$(curl -s -o /dev/null -w '%{http_code}' "$URL")" = 200 ] && break; sleep 2; done
echo "page: $(curl -s -o /dev/null -w '%{http_code}' "$URL") $URL"
echo "redirect: $(curl -s -o /dev/null -w '%{http_code}' https://lilavati.pages.dev/fourier) /fourier"
