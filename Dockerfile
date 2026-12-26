FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production DB_PATH=/data/polls.db
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev && mkdir /data && chown node /data
COPY src ./src
COPY public ./public
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --start-period=5s CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "src/index.js"]
