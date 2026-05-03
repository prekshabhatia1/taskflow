# TaskFlow — Team Task Manager

A full-stack project and task management app with role-based access control, built with React + Express.

🔗 **Live Demo:** [Deploy to Railway → see below]  
📦 **Stack:** React, Vite, Express, lowdb (JSON), JWT

---

## Features

- **Authentication** — Signup/Login with JWT. First user auto-becomes admin.
- **Projects** — Create, view, and manage projects with custom colors
- **Kanban Board** — Drag tasks through To Do / In Progress / Review / Done
- **List View** — Table view with inline status updates
- **Task Management** — Full CRUD with title, description, priority, assignee, due dates
- **Role-Based Access Control:**
  - **Admin** — Full control: create projects, manage team, delete anything
  - **Member** — Can view/create/edit tasks in assigned projects only
- **Team Management** — Admin can add/remove members and change roles
- **Dashboard** — Stats, my tasks, project progress, recent activity
- **Overdue Detection** — Visual indicators for overdue tasks

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, React Router v6 |
| Styling | Pure CSS with CSS variables |
| State | React Context + local state |
| Backend | Node.js, Express 4 |
| Database | lowdb (JSON file, zero config) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Deployment | Railway (monorepo) |

---

## Local Development

### Prerequisites
- Node.js 18+

### Setup

```bash
# Clone
git clone <your-repo-url>
cd taskflow

# Install all deps
cd backend && npm install
cd ../frontend && npm install

# Start backend (terminal 1)
cd backend
cp .env.example .env
npm run dev   # runs on :3001

# Start frontend (terminal 2)
cd frontend
npm run dev   # runs on :5173
```

Open http://localhost:5173 — API calls proxy to backend automatically.

---

## Deploy to Railway

### Option 1: One-Click (Recommended)

1. Push this repo to GitHub
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
3. Select your repo
4. Railway auto-detects the `railway.toml` config
5. Add environment variables:
   ```
   JWT_SECRET=your-super-secret-key-here
   NODE_ENV=production
   ```
6. Deploy → get your live URL ✅

### Option 2: Railway CLI

```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

### Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | 3001 | Server port (Railway sets this automatically) |
| `JWT_SECRET` | **Yes** | — | Secret for JWT signing (use a long random string) |
| `NODE_ENV` | No | development | Set to `production` in Railway |

---

## API Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | — | Register new user |
| POST | `/api/auth/login` | — | Login, get token |
| GET | `/api/auth/me` | ✓ | Get current user |

### Projects
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/projects` | Member | List your projects |
| POST | `/api/projects` | Admin | Create project |
| GET | `/api/projects/:id` | Member | Get project + members + tasks |
| PUT | `/api/projects/:id` | Project Admin | Update project |
| DELETE | `/api/projects/:id` | Admin | Delete project |
| POST | `/api/projects/:id/members` | Project Admin | Add member |
| DELETE | `/api/projects/:id/members/:userId` | Project Admin | Remove member |

### Tasks
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/tasks` | ✓ | All tasks you have access to |
| GET | `/api/tasks/project/:id` | ✓ | Tasks for a project |
| POST | `/api/tasks` | ✓ | Create task |
| PUT | `/api/tasks/:id` | ✓ | Update task |
| DELETE | `/api/tasks/:id` | ✓ | Delete task |

### Users
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/users` | ✓ | List all users |
| PUT | `/api/users/:id/role` | Admin | Change user role |

---

## Project Structure

```
taskflow/
├── railway.toml          # Railway deployment config
├── package.json          # Root scripts
├── backend/
│   ├── server.js         # Express app entry
│   ├── db/index.js       # lowdb setup
│   ├── middleware/auth.js # JWT middleware + RBAC
│   └── routes/
│       ├── auth.js
│       ├── projects.js
│       ├── tasks.js
│       └── users.js
└── frontend/
    ├── vite.config.js
    └── src/
        ├── api/index.js   # Axios client
        ├── context/       # Auth context
        ├── pages/         # Dashboard, Projects, ProjectDetail, Team
        └── components/    # Layout, Sidebar
```

---

## Design Decisions

- **lowdb** — Zero-config JSON database, perfect for demo/hackathon. Swap to PostgreSQL via Railway plugin for production scale.
- **First user = admin** — Simple onboarding for new workspaces.
- **JWT in localStorage** — Simple for demo; use httpOnly cookies for production.
- **Monorepo** — Frontend builds into `dist/`, served by Express as static files. Single Railway service, single URL.

---

## License

MIT
