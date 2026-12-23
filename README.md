# Merry Christmas Spin the Wheel (K&N)

## State and storage
Game state lives only in Upstash Redis, under the single key `xmas:state`. Pushing code or redeploying never seeds, resets, or deletes that key.

Only admin actions and player spins change state. `Reset game` deletes all players and refills the prizes, and first saves the previous state to `xmas:state:backup`.

Local and production share live data when they use the exact same `KV_REST_API_URL` and `KV_REST_API_TOKEN` values. The host panel shows a short `DB` fingerprint plus the revision and last update time. Local and production must show the same `DB` fingerprint; if they differ, the environment values point at different Redis databases.

## Deploy for free
1. Upload this folder (unzipped) to a new GitHub repository.
2. On vercel.com: Add New > Project > import the repository > Deploy.
3. In the project: Storage > Upstash > Redis > choose the Free plan > connect it to the project.
4. Settings > Environment Variables: add ADMIN_PASSWORD with your own password.
5. Deployments > Redeploy (needed so steps 3 and 4 take effect).

## Play
Open your site, log in, add a name and number of spins, then Copy link and send it.
Press "Reset game" after testing. It deletes test players and refills the prizes.

## Run locally (optional)
1. `npm install`
2. Copy `.env.example` to `.env` and fill in `ADMIN_PASSWORD`, `KV_REST_API_URL`, and `KV_REST_API_TOKEN`.
3. Use the exact KV values from Vercel Production if local dev should share live data. `vercel env pull .env.local` can fetch them; copy those values into `.env` (or run `npm run dev -- --dotenv .env.local`), or copy them from the Vercel dashboard.
4. `npm run dev`
5. Log in to the host panel and confirm the `DB` fingerprint matches production before making changes.

Warning: local dev with production KV values writes to the live game, including spins and resets.
