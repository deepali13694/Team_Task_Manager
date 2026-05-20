# ⚡ TaskFlow – Team Task Manager

TaskFlow is a production-ready, full-stack, real-time team task management platform. Inspired by Jira and Trello, it permits collaborative teams to launch projects, allocate columns on drag-and-drop Kanban boards, discuss cards in threaded comments, monitor workloads via Recharts graphics dashboards, and control role-based workspace privileges (Admin vs Member). Real-time bidirectionality is powered by Socket.io.

---

## 🚀 Technical Stack
- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide Icons, Zustand, Recharts, Framer Motion, Axios.
- **Backend**: Node.js, Express, TypeScript, Socket.io, JWT Authentication, bcryptjs, MongoDB Atlas + Mongoose.
- **Deployment**: Railway deployment-ready.

---

## 📂 Project Directory Structure
```
d:\Team_Task_Manager/
├── backend/
│   ├── src/
│   │   ├── config/          # Socket.io & DB connections
│   │   ├── controllers/     # Auth, Projects, Tasks, and Users controllers
│   │   ├── middleware/      # Authentication guards, admin checks, error handlers, zod validators
│   │   ├── models/          # Mongoose database schemas (User, Project, Task)
│   │   ├── routes/          # Express route bindings
│   │   ├── utils/           # Zod schemas, seeding tools
│   │   └── index.ts         # Backend API entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── app/             # App router pages (dashboard, projects, users, auth)
│   │   ├── components/      # UI components (collapsible Sidebar, Navbar, Toasts, Kanban, ClientLayout)
│   │   ├── hooks/           # custom hooks (useSocket)
│   │   ├── lib/             # API client instances (Axios)
│   │   ├── store/           # Zustand global state (auth, projects, toasts)
│   │   └── types/           # Unified TypeScript typings
│   ├── package.json
│   └── tailwind.config.ts
└── README.md
```

---

## 🛠️ Local Development Setup

### Prerequisite
- [Node.js](https://nodejs.org/) v18 or later.
- [MongoDB](https://www.mongodb.com/) running locally or a MongoDB Atlas URI string.

---

### 1. Backend Server Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your environment file:
   - Create a `.env` file in the `backend/` directory using the `.env.example` template:
     ```env
     PORT=5000
     MONGODB_URI=mongodb://127.0.0.1:27017/taskflow
     JWT_SECRET=taskflow_super_secret_key_12345
     NODE_ENV=development
     ```
4. **Seed the database** (Highly Recommended to review features instantly):
   - Generates an Admin, 2 Members, 1 Project board, and several pre-configured tasks:
     ```bash
     npm run seed
     ```
5. Spin up the backend API dev server:
   ```bash
   npm run dev
   ```
   - The server will run at: `http://localhost:5000`

---

### 2. Frontend Web Application Setup
1. Open a new terminal session and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Next.js dev server:
   ```bash
   npm run dev
   ```
   - Open your browser and navigate to: `http://localhost:3000`

---

## 🔑 Demo Login Credentials
To inspect the system, use the seeded database accounts:

| Role | Username | Email | Password |
|---|---|---|---|
| **Admin** | Alice Admin | `admin@taskflow.com` | `admin123` |
| **Member** | Bob Member | `bob@taskflow.com` | `member123` |
| **Member** | Charlie Member | `charlie@taskflow.com` | `member123` |

---

## 🔗 Core API Endpoints

### 🔐 Authentication (`/api/auth`)
- `POST /api/auth/register` - Registers a member. Returns JWT token and User body.
- `POST /api/auth/login` - Authenticates user. Returns JWT token and User body.
- `GET /api/auth/me` - Resolves current user profile. [Protected]

### 📂 Projects (`/api/projects`)
- `GET /api/projects` - Lists projects that the user belongs to (Admins see all). [Protected]
- `GET /api/projects/:id` - Resolves single project details. [Protected]
- `POST /api/projects` - Creates a project board. [Protected][Admin Only]
- `PUT /api/projects/:id` - Modifies project details. [Protected][Admin Only]
- `DELETE /api/projects/:id` - Evicts a project board and cascades tasks deletion. [Protected][Admin Only]

### ⚡ Tasks (`/api/tasks`)
- `GET /api/tasks?projectId=id` - Lists all tasks of a project. [Protected]
- `POST /api/tasks` - Publishes a task inside a project. [Protected][Admin Only]
- `PUT /api/tasks/:id` - Modifies a task. Admins can edit anything; normal members can only update `status` (Kanban drag drops). [Protected]
- `DELETE /api/tasks/:id` - Permanently deletes a task. [Protected][Admin Only]
- `POST /api/tasks/:id/comments` - Publishes a discussion comment. [Protected]
- `DELETE /api/tasks/:taskId/comments/:commentId` - Removes a comment. [Protected]

### 👥 Users Management (`/api/users`)
- `GET /api/users` - Lists all workspace members. [Protected][Admin Only]
- `PUT /api/users/role` - Swaps role permissions of a member. [Protected][Admin Only]
- `DELETE /api/users/:id` - Evicts a member from workspace records. [Protected][Admin Only]

---

## 🔌 WebSockets Real-Time Sync Details
1. When a user visits a Kanban board, the React hook `useSocket` joins room `project_{projectId}`.
2. In-board operations (creating tasks, moving cards, adding comments) fire REST requests.
3. Express handlers process operations and broadcast socket triggers (`task_created`, `task_updated`, `task_deleted`) to the project room.
4. Active socket streams hook into the local frontend Zustand store, dynamically triggering Framer Motion card slide migrations and notification toasts to all connected collaborators instantly.

---

## 🚀 Railway Deployment Guide
TaskFlow is fully structured to deploy smoothly on **Railway**:

### Backend Deployment
1. Connect your Github Repository to Railway.
2. Link the `/backend` folder.
3. Configure the Env variables inside the Railway Dashboard:
   - `PORT=5000`
   - `MONGODB_URI` = (Your MongoDB Atlas connection URI string)
   - `JWT_SECRET` = (A secure random secret key)
   - `NODE_ENV=production`
4. Railway will auto-run `npm run build` (triggering TypeScript compiler) and run the start script.

### Frontend Deployment
1. Link the `/frontend` folder.
2. Configure the Env variables inside the Railway Dashboard:
   - `NEXT_PUBLIC_API_URL` = `https://your-backend-railway-url.up.railway.app/api`
   - `NEXT_PUBLIC_SOCKET_URL` = `https://your-backend-railway-url.up.railway.app`
3. Railway will compile the static Next.js pages and launch the web server on port 3000.
