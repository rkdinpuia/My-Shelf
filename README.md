# My Shelf on Netlify

Folders: `public/` (the website), `netlify/functions/` (two small server functions: `ai` and `sync`).

## Environment variables (Netlify > Site configuration > Environment variables)

| Name | What it is |
|---|---|
| ANTHROPIC_API_KEY | Your key from console.anthropic.com (set a monthly spend limit there) |
| ACCESS_CODES | Comma-separated codes, one per person, e.g. `rk-9f3k2m7x,sam-4t8q1z6b`. Use long random strings. |
| DAILY_LIMIT | Optional. AI requests per code per day (default 60) |
| ANTHROPIC_MODEL | Optional. Default `claude-sonnet-5-5`. Use `claude-haiku-5-5` to spend less |

Each access code is one person: it switches on the AI features and keeps that person's shelf synced and private from the others. Remove a code to remove that person's access.

## Deploy with the Netlify CLI

    npm install -g netlify-cli
    npm install
    netlify login
    netlify sites:create
    netlify env:set ANTHROPIC_API_KEY "sk-ant-..."
    netlify env:set ACCESS_CODES "your-code-here"
    netlify deploy --prod

## Deploy with GitHub

Upload this folder to a GitHub repo, then Netlify > Add new site > Import an existing project, pick the repo, and add the environment variables above. Netlify reads `netlify.toml` for everything else.
