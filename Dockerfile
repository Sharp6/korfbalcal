# The build output is static files, identical for every architecture, so build on the
# runner's native platform rather than under QEMU. Only the nginx stage is per-arch.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build

WORKDIR /usr/local/app
# The lock file is written by npm 11; node 22 ships npm 10, which reads it differently
# and refuses `npm ci`.
RUN npm install -g npm@11
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.30.4-alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /usr/local/app/dist/korfbalcal/browser /usr/share/nginx/html
EXPOSE 80
