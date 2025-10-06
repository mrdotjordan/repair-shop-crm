# Use Node.js 18 LTS
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (including dev dependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build the frontend
RUN npm run build

# Copy built files to server public directory
RUN mkdir -p server/public && cp -r dist/* server/public/

# Explicitly ensure intake files are in the build
RUN echo "Checking if intake files are in dist..." && find dist -name "*Intake*" || echo "No intake files found in dist"

# Install server dependencies (multer)
RUN cd server && npm install multer

# Remove dev dependencies to reduce image size
RUN npm ci --only=production && npm cache clean --force

# Create data directory for SQLite database and uploads directory
RUN mkdir -p data server/uploads

# Ensure source files are preserved (for debugging and potential future use)
RUN ls -la src/pages/ | grep Intake || echo "Intake files not found"
RUN ls -la src/components/intake/ || echo "Intake components not found"

# Expose port
EXPOSE 4000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=4000

# Start the application
CMD ["node", "server/index.js"]

