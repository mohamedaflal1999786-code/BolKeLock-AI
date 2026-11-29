FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts
COPY server.mjs ./
COPY public ./public
ENV DATA_DIR=/app/data
EXPOSE 3000
CMD ["node","server.mjs"]
