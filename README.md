# Retivio Web

Angular web client for the Retivio digital library. It calls the Java Spring Boot API for catalogue data, book recommendations, demo borrow history, and reviews.

## Requirements

- Node.js 22.22.3 or newer in the Node 22 line
- npm

## Run locally

```bash
npm install
npm start
```

The development build defaults to `http://localhost:8080` for the API. Change `apiBaseUrl` in `src/environments/environment.ts` if the API runs elsewhere. The API must allow the local Angular origin through `CORS_ALLOWED_ORIGINS`.

## Production

GitHub Actions builds the production app with the GitHub Pages base path and publishes the browser bundle to the existing `gh-pages` branch. Set the repository Actions variable `VITE_API_BASE_URL` to the public HTTPS base URL of the deployed Spring Boot API; the workflow maps it into Angular's production environment. Until configured, the app reports that the API URL is missing.

The deployed API and recommendation service must both be reachable over HTTPS for the complete hosted experience. The current API demo repositories keep write operations in memory, so demo borrowing and ratings reset when the API restarts.

## Frontend

- Angular standalone component and template in `src/app`
- Typed book and recommendation models in `src/app/book.model.ts`
- API URL configuration in `src/environments`
- Responsive styles in `src/styles.css`
