FROM node:20-slim

WORKDIR /app

RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY backend/package*.json ./backend/
RUN cd backend && npm install --production

COPY backend ./backend
COPY src/frontend/build ./frontend/build

RUN npm install -g serve

EXPOSE 3004 3005

CMD sh -c "cd /app/backend && node index.js & serve -s /app/frontend/build -l 3005"
