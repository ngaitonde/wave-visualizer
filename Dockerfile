FROM node:22-alpine
WORKDIR /app
COPY index.html server.js ./
COPY fonts ./fonts
USER node
EXPOSE 8080 9100
CMD ["node", "server.js"]
