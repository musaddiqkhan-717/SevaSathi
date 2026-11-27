# Release checklist

1. Review source and make your own substantive hackathon contributions; verify AI assistance rules.
2. Create a public GitHub repository. Do not commit secrets, personal records or recordings.
3. Upload all source files including hidden .github and .env.example files, not the ZIP itself.
4. Check GitHub Actions: Verify SevaSathi should pass. This workflow is newly configured and not yet run remotely.
5. Ask a friend to clone the public repository and run `docker compose up --build` without `.env`.
6. Open port 3000 and `/health`; verify the main page and regional audio capability endpoint.
7. Complete an actual voice-only pension journey in Edge, reject a misheard value, confirm a correction, and download the preparation summary.
8. Optional hosting: use a Docker-capable service with HTTPS, a public port routed to the container, and no cloud voice credentials. Review provider pricing and availability before deploying. Browser speech support is device-dependent even on HTTPS.
9. Record the actual working prototype and disclose remaining limitations. No public live link is required.
