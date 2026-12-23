# The whole game in one container. Build: docker build -f Containerfile -t chimeraverse .   Play: docker run -p 8080:8080 chimeraverse
FROM node:22-alpine
WORKDIR /play
COPY . .
ENV HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node","serve.mjs"]
