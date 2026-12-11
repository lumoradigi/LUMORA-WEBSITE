# LUMORA Agent Worker

This is the source for the separate `lumora-agent` Cloudflare Worker.
It is isolated from the public LUMORA website, which remains in `website/`.

## Runtime secrets

Set these in the Cloudflare Worker under Settings → Variables and Secrets:

- `OPENAI_API_KEY` — OpenAI API key
- `LUMORA_AGENT_TOKEN` — long random bearer token for protecting the /chat endpoint

The Wrangler setting `keep_vars: true` is intentional: it preserves runtime
variables and secrets already configured in the Cloudflare dashboard.

## Cloudflare Workers Builds

Connect the existing `lumora-agent` Worker to this GitHub repository:

- Repository: `lumoradigi/LUMORA-WEBSITE`
- Branch: `main`
- Root directory: `agent`
- Build command: leave blank
- Deploy command: `npm run deploy`

Do not change the root directory for the separate Pages website project.

After connecting GitHub, a new commit to `main` triggers the first build.
The Worker name in Cloudflare must match `name` in `wrangler.jsonc`:
`lumora-agent`.

## Endpoints

- `GET /health` — public health status; does not call OpenAI.
- `POST /chat` — protected with `Authorization: Bearer <LUMORA_AGENT_TOKEN>`.
  JSON body: `{"message":"Hello"}`.

The first version connects the Worker to the OpenAI Responses API. It does not
yet connect Clay, Apollo, Close, Gmail, Stripe, voice calling, demo creation,
or website delivery. Those integrations must be implemented and tested before
the Worker can perform those operations.
