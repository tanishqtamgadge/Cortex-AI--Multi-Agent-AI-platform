# Production Deployment

## Recommended topology

Deploy the Vite frontend to Vercel. Keep the four Express backend services
(gateway, auth, chat, and agent) on AWS ECS. This repository already contains
the GitHub Actions workflow that builds and pushes the four backend images to
ECR and forces new ECS deployments. The backend uses service-to-service URLs,
Redis, MongoDB, S3, and local temporary files during a request; it is not a
single Vercel serverless application.

## Vercel frontend

1. Import the GitHub repository into Vercel.
2. Leave the project root at the repository root.
3. Vercel uses `vercel.json` to build both apps: the existing workspace in
   `frontend/` and the animated landing page in `landing/`, then copies the
   landing build to `/welcome/` inside `frontend/dist`. Logged-out visitors to
   `/` are redirected to `/welcome/`; signed-in users continue to the workspace.
   Append `?classic=1` to `/` to reach the previous sign-in screen. The build
   requires Node.js `24.12.0` or newer.
4. Add these Vercel environment variables (used by both the workspace and the
   landing page):

   - `VITE_SERVER_URL`: the public HTTPS URL of the gateway.
   - `VITE_FIREBASE_API_KEY`: the Firebase web API key.

5. Add the deployed Vercel URL to Firebase Authorized Domains. The landing page
   uses the same Firebase project and Google popup flow on the same origin, so
   no extra OAuth origin is needed.

6. After the backend is live, set `VITE_SERVER_URL` to the HTTPS gateway URL
   and redeploy the frontend.

## ECS backend

Create four ECS services from these images:

- `gateway` on port `8000` (the only public service)
- `auth-service` on port `8001`
- `chat-service` on port `8002`
- `agent-service` on port `8003`

Put the services in the same private network. Only the gateway should have a
public load balancer or public security-group ingress. The gateway must reach
the other services through private service discovery URLs.

Set the GitHub Actions secrets used by `.github/workflows/deploy.yml`:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `AWS_ACCESS_KEY`
- `AWS_SECRET_ACCESS_KEY`
- `ECS_CLUSTER`
- `GATEWAY_SERVICE`
- `AUTH_SERVICE`
- `CHAT_SERVICE`
- `AGENT_SERVICE`

Set the repository variable `ENABLE_BACKEND_DEPLOY=true` to enable the ECS
job. Until then, CI still validates the frontend and backend without failing
because AWS has not been configured.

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
