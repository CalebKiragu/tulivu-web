# tulivu-web

Tulivu frontend SPA (React + Vite + Tailwind), served by Caddy on AWS Lightsail.

## Scope
- Frontend UI only (`src/`, `index.html`, Vite build).
- Calls the Tulivu API via `VITE_API_BASE_URL`.

## Branch / environment mapping
- `main` → production (`https://tulivu.app`) with `VITE_API_BASE_URL=https://api.tulivu.app`
- `dev` → staging with `VITE_API_BASE_URL=https://dev-api.tulivu.app`

## Dev
```bash
git submodule update --init --recursive
pnpm install
cp .env.development.example .env.local # or set VITE_API_BASE_URL
pnpm dev
```

## Build
```bash
pnpm install --frozen-lockfile
pnpm build
```
Build output is written to `dist/client`.

## Shared packages
`packages/` is a git submodule pointing to [`tulivu-packages`](https://github.com/CalebKiragu/tulivu-packages.git) (`shared`, `ad-platforms`). Pin updates by advancing the submodule ref in a PR.

```bash
git submodule update --init --recursive
# to update shared packages:
cd packages && git checkout main && git pull && cd .. && git add packages
```

## Deploy to Lightsail

The [static deployment workflow](.github/workflows/deploy-static.yml) uploads
production builds to `/home/ubuntu/www/prod` and staging builds to
`/home/ubuntu/www/dev`. Caddy mounts those paths and handles SPA routing.

Configure `LIGHTSAIL_SSH_KEY` and `LIGHTSAIL_SSH_KNOWN_HOSTS` in GitHub Actions.
Use the instance's verified SSH host key for the known-hosts entry. The workflow
uploads assets before replacing the HTML entry point, then checks the public
HTML and API health.
