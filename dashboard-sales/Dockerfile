FROM node:22-bookworm-slim AS build
WORKDIR /app/dashboard-sales
COPY dashboard-sales/package.json dashboard-sales/package-lock.json ./
RUN npm ci
COPY dashboard-sales/ ./
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY VITE_SUPABASE_PROJECT_ID=$VITE_SUPABASE_PROJECT_ID
COPY starfield.js starfield.d.ts logoadereso.webp /app/
RUN npm run build
RUN npm exec bun -- build scripts/diio/meetings.ts --target=node --outfile=diio-meetings.mjs
WORKDIR /app
COPY index.html case-hub.html starfield.js roi-standalone.js roi-share.js wallet-standalone.js wallet-share.js brand-system.css chapter-index.js academy-sync.js academy-missions.js academy-curriculum.js academy-missions.css commercial-guides.js dashboard-settings.js logoadereso.webp e6e8672e.webp ./private-hub/
COPY assets/adereso-symbol.svg ./private-hub/assets/adereso-symbol.svg
COPY assets/pricing-channels/ ./private-hub/assets/pricing-channels/
COPY assets/brochure-logos/ ./private-hub/assets/brochure-logos/
COPY assets/brochure-credentials/ ./private-hub/assets/brochure-credentials/
COPY demo-catalog.css demo-catalog.js brochure.css brochure.js brochure-pdf.js brochure-share.js brochure-activity.js brochure-releases.js brochure-releases.json ./private-hub/
COPY dashboard-sales/private-assets/hub-usage.html dashboard-sales/private-assets/hub-usage.js ./private-hub/
COPY academy/index.html ./private-hub/academy/index.html
COPY argumentaciones/index.html ./private-hub/argumentaciones/index.html
COPY operativa/index.html operativa/adobo-flow.css ./private-hub/operativa/
COPY wiki/index.html wiki/wiki.css wiki/wiki.js wiki/learning.js wiki/learning.css ./private-hub/wiki/
COPY playbook/index.html ./private-hub/playbook/index.html
COPY dashboard/index.html ./private-hub/dashboard/index.html

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/dashboard-sales/.output ./.output
COPY --from=build --chown=node:node /app/private-hub ./private-hub
COPY --chown=node:node dashboard-sales/scripts/diio/sync.mjs ./diio-sync.mjs
COPY --chown=node:node dashboard-sales/scripts/diio/sentiment.mjs ./sentiment.mjs
COPY --chown=node:node dashboard-sales/scripts/diio/sentiment-expanded.mjs ./sentiment-expanded.mjs
COPY --from=build --chown=node:node /app/dashboard-sales/diio-meetings.mjs ./diio-meetings.mjs
USER node
EXPOSE 3000
CMD ["node", "--import", "./diio-sync.mjs", ".output/server/index.mjs"]
