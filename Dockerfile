# 1) build the static site from source
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# test copies only (e.g. the rentals test service): SITE_NOINDEX=1 builds without analytics, ads or pixel tags; unset on the live site
ARG SITE_NOINDEX
RUN npx tsx src/build.tsx

# 2) Caddy serves dist/ (clean URLs, 301s, 404s) and proxies /api/* to the form handler
FROM node:22-alpine
RUN apk add --no-cache caddy
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/redirects.caddy /etc/caddy/redirects.caddy
COPY --from=build /app/dist /srv
# rentals page shell (header, footer, styles): the Node server fills it with CRM data on each visit
COPY --from=build /app/rentals-shell.html /app/rentals-shell.html
# server runtime dependency (pdfkit, for the Property Insights PDF): installed from server/package-lock.json, no dev packages
COPY server/package.json server/package-lock.json /app/
RUN cd /app && npm ci --omit=dev --no-audit --no-fund
COPY server/api.mjs server/crm-leads.mjs server/property.mjs server/pdf.mjs server/map.mjs server/rentals.mjs server/rentals-crm.mjs server/rentals-pages.mjs server/rentals-mock.mjs server/rentals-seed.json content/collections/consultation.json content/collections/pricing.json content/collections/ownership.json content/collections/pi-guidance.json /app/
COPY server/fonts /app/fonts
COPY server/report-assets /app/report-assets
# Property Insights permit database: server side only (never under /srv, so Caddy cannot serve it)
COPY server/data/property-insights.json.gz /app/data/property-insights.json.gz
CMD ["sh", "-c", "(while true; do node --max-old-space-size=320 /app/api.mjs; sleep 2; done) & exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile"]
