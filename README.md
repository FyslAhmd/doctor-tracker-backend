# Doctor Tracker — Backend API

RESTful backend API for **Doctor Tracker**, built with Node.js, Express, TypeScript (strict), MongoDB (Mongoose), and Zod.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Start development server
npm run dev
```

## Available Scripts

| Script              | Description                                         |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Start dev server with hot reload (`tsx watch`)      |
| `npm run build`     | Compile TypeScript to `dist/`                       |
| `npm start`         | Run compiled production build                       |
| `npm run typecheck` | Type-check without emitting                         |
| `npm run lint`      | Run ESLint                                          |
| `npm run format`    | Format code with Prettier                           |
| `npm run seed`      | Seed MongoDB with demo admin, doctors, and patients |

## Health Check

```
GET /api/v1/health
```
