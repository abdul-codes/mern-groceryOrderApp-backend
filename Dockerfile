FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./

RUN apk add --no-cache bash
RUN npm install
RUN npm install -g typescript ts-node @types/node


COPY . .

CMD ["npx" ,"ts-node", "./src/index.ts"]