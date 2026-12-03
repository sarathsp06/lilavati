# Deploying Lilavati

For maintainers and agents. The site is the Cloudflare Pages project `lilavati`, uploaded directly (no Git integration).

## With wrangler (the usual way)

Once per machine, `npx wrangler login`. Then, from an up-to-date `main`:

```sh
sh tools/deploy.sh <slug>     # build.sh, keeps the committed og pictures, deploys, waits for /<slug>/ and checks /fourier
```

wrangler uploads only the files that changed and sends `web/_redirects` with the deployment.

## Without wrangler: the API


Get the project's upload token (`GET /accounts/{id}/pages/projects/lilavati/upload-token`, `result.jwt`)
into a private file, then:

```sh
(cd tools && npm i)
./build.sh
CF_PAGES_JWT_FILE=/path/to/jwt node tools/pages_upload.mjs   # uploads dist/site, writes /tmp/lilavati-manifest.json
```

and create the deployment: `POST /accounts/{id}/pages/projects/lilavati/deployments` with form fields
`manifest` (that JSON), `branch=main` and `_redirects` (the contents of `web/_redirects`, which sends the old
`/fourier/` and `/motion/` addresses to the new ones). Send `_redirects` as a file part (in JavaScript,
`form.append('_redirects', new Blob([text]), '_redirects')`): as a plain text field it is silently ignored and the old
addresses stop redirecting. Check `curl -sI https://lilavati.pages.dev/fourier` answers 301 afterwards.
