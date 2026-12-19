# Production Deployment

## Recommended topology

Deploy the Vite frontend to Vercel. Keep the four Express backend services
(gateway, auth, chat, and agent) on a long-running container platform such as
ECS, Railway, Render, or Fly.io. The backend uses service-to-service URLs,
Redis, MongoDB, S3, and local temporary files during a request; it is not a
single Vercel serverless application.

## Vercel frontend

1. Import the GitHub repository into Vercel.
2. Leave the project root at the repository root.
3. Vercel will use `vercel.json` to build `frontend` and publish `frontend/dist`.
4. Add these Vercel environment variables:

   - `VITE_SERVER_URL`: the public HTTPS URL of the gateway.
   - `VITE_FIREBASE_API_KEY`: the Firebase web API key.

5. Add the deployed Vercel URL to Firebase Authorized Domains.

## Backend production variables

Copy each service's `.env.example` into the platform's secret manager. Do not
commit `.env` files or Firebase service-account JSON files.

For a frontend and API hosted on different sites, use:

- `FRONTEND_URL=https://your-vercel-domain`
- `COOKIE_SAMESITE=none`
- `COOKIE_SECURE=true`
- HTTPS for every backend service

Use the same long random `INTERNAL_API_KEY` only between the gateway and its
internal services. Restrict auth, chat, and agent network access so they cannot
be reached directly from the public internet.

## Required production checks

- Configure a private S3 bucket and least-privilege IAM credentials.
- Configure MongoDB and Redis TLS connections and network allowlists.
- Create the Pinecone index with the expected 1024-dimensional vectors.
- Set `KEY_ENCRYPTION_KEY` to a new random 32-byte hex key and store it only in
  the agent secret manager.
- Rotate any credentials that have ever been pasted into chat or committed
  locally.
- Set `VITE_SERVER_URL` to HTTPS; never use `localhost` in Vercel.

## Important limitation

The current backend is not deployable as one standard Vercel static project.
It starts multiple Express servers, proxies between them, and writes temporary
uploads to disk. Deploying only the frontend to Vercel is the supported path
without a backend rewrite.
