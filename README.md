# Expense Tracker Frontend

A modern web application for tracking personal expenses with receipt upload and AI-powered data extraction.

## About

Expense Tracker helps you manage your personal finances by:

- **Manual Expense Entry** - Quickly log expenses with amount, category, description, and location
- **Receipt Upload (OCR)** - Upload PDF bank receipts and automatically extract expense details using AI
- **Location Tracking** - Auto-detect your location when adding expenses
- **Budget Management** - Set monthly/weekly budgets for different spending categories
- **Calendar View** - Visualize your expenses by day in an interactive calendar

## Features

| Feature                   | Description                                                             |
| ------------------------- | ----------------------------------------------------------------------- |
| **Authentication**        | JWT-based auth with signup, login, and logout                           |
| **Expense Tracking**      | Add expenses manually or via PDF receipt upload                         |
| **AI Receipt Processing** | Automatic extraction of amount, recipient, bank, date from PDF receipts |
| **Categories**            | Custom expense categories (eat, shopping, transport, etc.)              |
| **Budgets**               | Set spending limits per category with alert thresholds                  |
| **Location**              | GPS-based location tracking for expenses                                |
| **Calendar View**         | Interactive calendar showing daily spending totals                      |

## Tech Stack

- **Framework**: [Vite](https://vitejs.dev/) + [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Routing**: [TanStack Router](https://tanstack.com/router/latest) (file-based routing)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/) built on [Radix UI](https://www.radix-ui.com/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **HTTP Client**: [Axios](https://axios-http.com/)
- **Forms**: [React Hook Form](https://react-hook-form.com/) with [Zod](https://zod.dev/) validation

## Prerequisites

Before running this application, make sure you have:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **Backend API** running on `http://localhost:8080` - See [expense-tracker-api](../expense-tracker-api/)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure API URL

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=http://localhost:8080
```

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

### 4. Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Available Scripts

| Command           | Description                           |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start development server on port 3000 |
| `npm run build`   | Build for production                  |
| `npm run preview` | Preview production build locally      |
| `npm run test`    | Run tests with Vitest                 |

## Project Structure

```
expense-tracker-frontend/
├── src/
│   ├── components/       # Reusable UI components
│   │   └── ui/           # shadcn/ui components
│   ├── contexts/         # React contexts (Auth, etc.)
│   ├── lib/              # Utilities and API client
│   └── routes/           # File-based routing pages
│       ├── login.tsx
│       ├── signup.tsx
│       ├── index.tsx     # Dashboard/home
│       ├── expenses.tsx
│       ├── categories.tsx
│       └── budgets.tsx
├── public/               # Static assets
└── index.html            # Entry HTML
```

## Pages

| Route         | Page                            |
| ------------- | ------------------------------- |
| `/`           | Dashboard (Home)                |
| `/login`      | Login page                      |
| `/signup`     | Registration page               |
| `/expenses`   | Expense calendar and management |
| `/categories` | Category CRUD                   |
| `/budgets`    | Budget management               |
| `/profile`    | User profile                    |

## API Integration

The frontend communicates with the backend via REST API:

| Endpoint               | Method              | Description                    |
| ---------------------- | ------------------- | ------------------------------ |
| `/api/auth/signup`     | POST                | Register new user              |
| `/api/auth/login`      | POST                | Login and get JWT token        |
| `/api/expenses`        | GET/POST            | Get/Create expenses            |
| `/api/receipts/upload` | POST                | Upload and process receipt PDF |
| `/api/categories`      | GET/POST/PUT/DELETE | Category CRUD                  |
| `/api/budgets`         | GET/POST/PUT/DELETE | Budget CRUD                    |

All requests (except auth) include JWT token in Authorization header:

```
Authorization: Bearer <token>
```

## Environment Variables

| Variable            | Default                 | Description          |
| ------------------- | ----------------------- | -------------------- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | Backend API base URL |
