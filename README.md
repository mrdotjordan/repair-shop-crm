# Base44 App


This app was created automatically by Base44.
It's a Vite+React app that communicates with the Base44 API.

## Running the app

```bash
npm install
npm run dev # starts local API at http://localhost:4000 and Vite at http://localhost:5173
```

## Data persistence

- A SQLite database is created at `data/app.db` on first run.
- The server seeds minimal data (two users and default settings) if empty.
- To reset data, stop the app and delete the `data/` directory.

## Localhost web app

Run locally at `http://localhost:5173`:

```bash
npm install
npm run dev
```

Build static assets for hosting (served from `dist/`):

```bash
npm run build
```

## Building the app

```bash
npm run build
```

For more information and support, please contact Base44 support at app@base44.com.