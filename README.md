# College Event Management System

A full-stack web application for managing college events with real-time updates using React.js, Node.js, Express, MongoDB, and Socket.io.

## Features

### 🧩 User Roles

1. **Organiser**
   - Create events with details (name, description, date, time, venue, expected participants, category)
   - Automatic conflict checking before submission (no two events can share the same venue and date/time)
   - View all created events (approved, pending, rejected)
   - Edit or delete events before approval
   - View approval status and faculty remarks
   - Real-time notifications for approvals/rejections and student interest updates

2. **Faculty**
   - View all pending events
   - Approve or reject events
   - Automatic conflict checking before approval
   - Real-time updates when events are approved

3. **Student**
   - View all approved events
   - Mark "Interested" or "Not Interested"
   - Live interest count updates across all users
   - Real-time notifications for new approved events and event updates

## Tech Stack

- **Frontend**: React.js, Tailwind CSS, Axios, Socket.io-client, React Router
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, Socket.io, JWT, bcryptjs
- **Database**: MongoDB (local or Atlas)

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)
- npm or yarn

## Installation

1. **Clone or navigate to the project directory**

2. **Install dependencies for root, backend, and frontend:**
   ```bash
   npm run install-all
   ```

   Or install manually:
   ```bash
   npm install
   cd backend && npm install
   cd ../frontend && npm install
   ```

3. **Set up environment variables:**

   Create a `.env` file in the `backend` directory:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/event-management
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   NODE_ENV=development
   ```

   For MongoDB Atlas, use:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/event-management
   ```

## Running the Application

### Development Mode

Run both frontend and backend concurrently:
```bash
npm run dev
```

Or run separately:

**Backend** (port 5000):
```bash
npm run server
# or
cd backend && npm run dev
```

**Frontend** (port 3000):
```bash
npm run client
# or
cd frontend && npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Project Structure

```
college-event-management-system/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   └── Event.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── events.js
│   │   ├── approvals.js
│   │   └── interests.js
│   ├── server.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboards/
│   │   │   │   ├── OrganiserDashboard.js
│   │   │   │   ├── FacultyDashboard.js
│   │   │   │   └── StudentDashboard.js
│   │   │   ├── modals/
│   │   │   │   ├── CreateEventModal.js
│   │   │   │   └── EditEventModal.js
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   └── PrivateRoute.js
│   │   ├── context/
│   │   │   ├── AuthContext.js
│   │   │   └── SocketContext.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   ├── package.json
│   └── tailwind.config.js
├── package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Events
- `GET /api/events` - Get all events (filtered by role)
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create event (Organiser only)
- `PUT /api/events/:id` - Update event (Organiser only)
- `DELETE /api/events/:id` - Delete event (Organiser only)

### Approvals
- `GET /api/approvals/pending` - Get pending events (Faculty only)
- `POST /api/approvals/:id/approve` - Approve event (Faculty only)
- `POST /api/approvals/:id/reject` - Reject event (Faculty only)

### Interests
- `POST /api/interests/:eventId/interested` - Toggle interest (Student only)
- `GET /api/interests/:eventId/status` - Get interest status (Student only)

## Socket.io Events

### Client → Server
- `joinRoom` - Join a room (e.g., `organiser_${userId}`)

### Server → Client
- `eventApproved` - Event has been approved
- `eventUpdated` - Event has been updated
- `eventDeleted` - Event has been deleted
- `interestUpdated` - Interest count updated
- `notification` - General notification

## Database Models

### User
```javascript
{
  name: String,
  email: String (unique),
  role: String (enum: ['organiser', 'faculty', 'student']),
  passwordHash: String
}
```

### Event
```javascript
{
  title: String,
  description: String,
  venue: String,
  date: Date,
  time: String,
  expectedParticipants: Number,
  category: String,
  organiserId: ObjectId (ref: User),
  approvalStatus: String (enum: ['pending', 'approved', 'rejected']),
  facultyRemarks: String,
  interestedCount: Number,
  interestedStudents: [ObjectId]
}
```

## Security Features

- JWT-based authentication
- Password hashing with bcryptjs
- Role-based access control (RBAC)
- Protected routes with authentication middleware
- Input validation and sanitization

## Real-Time Features

- Live interest count updates
- Real-time event approval/rejection notifications
- Instant updates when new events are approved
- Organiser notifications for student interests

## Notes

- Make sure MongoDB is running before starting the backend
- All routes require authentication except registration and login
- Conflict checking is performed both on creation and approval
- Events can only be edited/deleted before approval
- Students can only view approved events

## Troubleshooting

1. **MongoDB Connection Error**: Ensure MongoDB is running and the connection string in `.env` is correct
2. **Port Already in Use**: Change the port in `.env` (backend) or `package.json` (frontend)
3. **CORS Errors**: Check that backend CORS is configured correctly
4. **Socket.io Connection Issues**: Verify both servers are running and Socket.io is properly configured

## License

ISC
