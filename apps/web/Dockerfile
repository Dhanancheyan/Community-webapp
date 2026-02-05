FROM node:20

WORKDIR /app

# Copy package files FIRST
COPY package*.json ./

# Install dependencies (this installs next)
RUN npm install

# Copy rest of the app
COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
