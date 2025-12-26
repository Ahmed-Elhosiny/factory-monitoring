# Factory Monitoring Backend API

A comprehensive backend system for factory management and monitoring built with Node.js, Express, and MongoDB. It supports authentication, user/machine management, production tracking, delivery records, scrap management, shift reports, ticket system, and rich dashboard analytics.

## Features

- **Authentication**: JWT-based authentication with password hashing (bcrypt)
- **User Management**: Role-based access control with departments (quality, electrical, mechanical, cleaning, safety, production)
- **Machine Management**: Track machines with targets and images
- **Production Tracking**: Product cards for recording production details
- **Delivery Management**: Deliver cards for customer deliveries
- **Hold Management**: Hold cards for products on hold
- **Scrap Management**: Track scrap records
- **Shift Reports**: Daily shift performance with time breakdowns and productivity metrics
- **Ticket System**: Maintenance and issue tracking with types and statuses
- **Dashboard Analytics**: Comprehensive analytics including user performance, shift summaries, machine stats, ticket statistics
- **Guides**: Instructional guides for operations
- **Logs**: Activity logging
- **Sales Management**: Sales representative tracking
- **Performance Metrics**: Performance tracking
- **Email Notifications**: Optional outbound email for notifications
- **Validation**: Input validation with Joi and centralized error handling
- **Deployment**: Supports both server and serverless (Vercel) deployment

## Tech Stack

- Runtime: Node.js + Express
- Database: MongoDB (Mongoose ODM)
- Auth: JWT (jsonwebtoken)
- Validation: Joi
- Email: Nodemailer (optional outbound notifications)

## Project Structure

```
factory-monitoring-backend/
├── api/
│   └── index.js                # Vercel serverless entry
├── src/
│   ├── config/
│   │   ├── config_db.js        # MongoDB connection
│   │   └── config_email.js     # Nodemailer transport + helpers
│   ├── controllers/            # Route handlers
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── deliverCardController.js
│   │   ├── guideController.js
│   │   ├── holdCardController.js
│   │   ├── logController.js
│   │   ├── machineController.js
│   │   ├── productCardController.js
│   │   ├── salesManController.js
│   │   ├── scrapController.js
│   │   ├── shiftReportController.js
│   │   ├── ticketController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── validationMiddleware.js
│   ├── models/                 # Mongoose models
│   │   ├── DeliverCard.js
│   │   ├── Guide.js
│   │   ├── HoldCard.js
│   │   ├── Log.js
│   │   ├── Machine.js
│   │   ├── Performance.js
│   │   ├── ProductCard.js
│   │   ├── SalesMan.js
│   │   ├── Scrap.js
│   │   ├── ShiftReport.js
│   │   ├── Ticket.js
│   │   └── User.js
│   └── routes/                 # Express routers
│       ├── authRoutes.js
│       ├── cardRoutes.js
│       ├── dashboardRoutes.js
│       ├── guideRoutes.js
│       ├── logRoutes.js
│       ├── machineRoutes.js
│       ├── salesManRoutes.js
│       ├── scrapRoutes.js
│       ├── shiftReportRoutes.js
│       ├── ticketRoutes.js
│       └── userRoutes.js
├── app.js                      # Express app (used by server & serverless)
├── server.js                   # Node server entry
├── package.json
├── vercel.json                 # Vercel config (serverless)
├── DEPLOYMENT.md               # Deployment guide
├── README.md                   # This file
└── .env.example                # Environment variables template
```

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Configure environment

```bash
copy .env.example .env
```

Edit `.env`:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/factory_monitoring
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=24h
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=Factory Monitoring <noreply@factory.com>
```

3. Run the API

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

4. Health check

```http
GET /health
```

## Authentication and Roles

- JWT token required for all API routes except `/health` and `/api/auth/login`.
- Roles (User.role):
  - `admin`
  - `<department>-operator`, `<department>-supervisor` where department ∈ {quality, electrical, mechanical, cleaning, safety, production}
  - Default role: `quality-operator`

Note: Middleware includes `adminOnly` helpers, but routes currently use `protect` (authenticated) without role gating. Apply role middleware where needed.

## Models Summary

- **User**: email, password (hashed), phoneNumber, firstName, lastName, role
- **Machine**: machineNumber (unique, uppercase), machineName, targetKmPerShift, machineImage
- **ShiftReport**:
  - `machineNumber` provided in request; model stores `machineId`
  - Times are objects: `{ hours: string, minutes: string }`
  - Fields: runningTimeHours, breakdownHours, setupHours, otherHours, productivityKm, targetKmPerShift, shift (A/B/C), date
  - Validation: sum of all time buckets ≤ 8 hours per shift
- **Ticket**:
  - type ∈ {quality, maintenance, electrical, mechanical, cleaning, safety, other}
  - status ∈ {pending, in-progress, closed}
  - fields: cause, attachment[], machineNumber, shift (A/B/C), date, ticketNumber auto-generated per shift
- **ProductCard**: Records for production including orderNumber, size, machine, shift, operator, weights, etc.
- **DeliverCard**: Records for deliveries including customerName, lotNumber, cableDescription, weights, dimensions, etc.
- **HoldCard**: Records for products on hold
- **Scrap**: Records for scrap materials
- **Guide**: Instructional guides
- **Log**: Activity logs
- **SalesMan**: Sales representative information
- **Performance**: Performance metrics

## Date Filtering

All controllers treat `startDate`/`endDate` as full inclusive days:

- start: 00:00:00.000 of the provided day
- end: 23:59:59.999 of the provided day

Examples:

- Single day: `?startDate=2025-11-30&endDate=2025-11-30`
- Range: `?startDate=2025-11-01&endDate=2025-11-30`

Use ISO `YYYY-MM-DD` format.

## API Overview

Base path: `/api`

### Auth

- `POST /auth/login`
- `GET /auth/me` (auth)

### Users (auth)

- `POST /users` (create user)
- `GET /users` (optional `?role=<role>`)
- `GET /users/:id`
- `PATCH /users/:id`
- `DELETE /users/:id`

### Machines (auth)

- `POST /machines`
- `GET /machines`
- `GET /machines/:id`
- `PATCH /machines/:id`
- `DELETE /machines/:id`

### Shift Reports (auth)

- `POST /shift-reports`
  - Body example:
  ```json
  {
    "machineNumber": "M001",
    "date": "2025-11-30",
    "runningTimeHours": { "hours": "4", "minutes": "30" },
    "breakdownHours": { "hours": "0", "minutes": "45" },
    "setupHours": { "hours": "1", "minutes": "15" },
    "otherHours": { "hours": "0", "minutes": "30" },
    "productivityKm": 95,
    "targetKmPerShift": 100,
    "shift": "A"
  }
  ```
- `GET /shift-reports` (filters: `machineId`, `userId`, `shift`, `startDate`, `endDate`)
- `GET /shift-reports/my-reports`
- `GET /shift-reports/:id`
- `GET /shift-reports/metrics` (period: daily|weekly|monthly)

### Tickets (auth)

- `POST /tickets` (type as above)
- `GET /tickets` (filters: type, status, shift, date range, machineNumber)
- `GET /tickets/:id`
- `GET /tickets/my-tickets`
- `PATCH /tickets/:id/status` (status ∈ pending|in-progress|closed)

### Cards (auth)

#### Product Cards
- `POST /cards/product`
- `GET /cards/product`
- `GET /cards/product/my-cards`
- `GET /cards/product/:id`
- `PATCH /cards/product/:id`
- `DELETE /cards/product/:id`

#### Hold Cards
- `POST /cards/hold`
- `GET /cards/hold`
- `GET /cards/hold/my-cards`
- `GET /cards/hold/:id`
- `PATCH /cards/hold/:id`
- `DELETE /cards/hold/:id`

#### Deliver Cards
- `POST /cards/deliver`
- `GET /cards/deliver`
- `GET /cards/deliver/my-cards`
- `GET /cards/deliver/:id`
- `PATCH /cards/deliver/:id`
- `DELETE /cards/deliver/:id`

### Scrap (auth)

- `POST /scrap`
- `GET /scrap`
- `GET /scrap/my-scrap`
- `GET /scrap/:id`
- `PATCH /scrap/:id`
- `DELETE /scrap/:id`

### Guides (auth)

- `POST /guides`
- `GET /guides`
- `GET /guides/:id`
- `PATCH /guides/:id`
- `DELETE /guides/:id`

### Logs (auth)

- `POST /logs`
- `GET /logs`
- `GET /logs/:id`
- `PATCH /logs/:id`
- `DELETE /logs/:id`

### SalesMen (auth)

- `POST /salesmen`
- `GET /salesmen`
- `GET /salesmen/:id`
- `PATCH /salesmen/:id`
- `DELETE /salesmen/:id`

### Dashboard (auth)

- `GET /dashboard/statistics` — user performance with pagination, sorting, filters
- `GET /dashboard/shift-summary` — A/B/C summary
- `GET /dashboard/shift-by-machine` — per machine aggregates
- `GET /dashboard/ticket-statistics` — ticket counts, distributions, resolution times
- `GET /dashboard/ticket-summary` — tickets grouped by shift/type

## Deployment

### Vercel (Serverless)

- `vercel.json` is configured to route all traffic to `api/index.js` (which exports the Express app).
- Set environment variables in Vercel Project Settings.

### Node server

```bash
npm start
```

## Email

Outbound email is optional. If configured, the system can send credentials and ticket notifications. Update `config_email.js` to map recipients for new ticket types as needed.

## Testing

No automated test suite is included yet. The `npm test` script is a placeholder.

## Security

- Password hashing (bcrypt)
- JWT authentication
- Input validation (Joi)
- Centralized error handling
- MongoDB indexes on frequently queried fields

## License

ISC

## Support

Please open an issue for bugs or questions.

```

```
