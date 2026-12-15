# GardenStudio AI

Standalone landscaping photo redesign and quote configurator Worker.

- Cloudflare Workers AI model: `@cf/black-forest-labs/flux-2-klein-4b`
- Binding name: `AI`
- No OpenAI key.
- The UI is embedded in worker.js, and is served from the Worker itself.
- Customers upload a JPG, PNG or WEBP photo, choose a project/material/style/features, and request an edited concept based on that photo.
- Estimate rates are illustrative and can be customised in the business settings panel (browser-local for this MVP).

Deploy this folder using Wrangler from Cloudflare Workers Builds. The AI binding is configured in wrangler.toml.
