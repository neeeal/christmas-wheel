# Merry Christmas Spin the Wheel (K&N)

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
npm install, create .env with ADMIN_PASSWORD, KV_REST_API_URL, KV_REST_API_TOKEN, then npm run dev.
"# christmas-wheel" 
