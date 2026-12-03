# Headless Chromium renderer: turns the app's /chop/* pages into print PDFs and PNGs.
FROM mcr.microsoft.com/playwright:v1.55.0-noble
WORKDIR /srv
RUN npm init -y >/dev/null && npm i --no-audit --no-fund playwright@1.55.0
COPY server.mjs ./
USER pwuser
EXPOSE 3100
CMD ["node", "server.mjs"]
