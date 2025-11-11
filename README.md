# Identity Reconciliation Service

A Node.js/TypeScript REST API service that reconciles customer identities by linking contacts that share email or phoneNumber.

## Features

- Links contacts that share either email or phoneNumber
- Automatically determines primary contact (oldest by creation date)
- Converts primary contacts to secondary when linking to older primaries
- Returns consolidated contact information

## Tech Stack

- Node.js with TypeScript
- Express.js
- Prisma ORM
- SQLite database

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Generate Prisma client:**
   ```bash
   npm run prisma:generate
   ```

3. **Run database migrations:**
   ```bash
   npm run prisma:migrate
   ```
   (This will create the SQLite database file automatically)

4. **Build the project:**
   ```bash
   npm run build
   ```

5. **Start the server:**
   ```bash
   npm start
   ```

   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000`

## API Endpoints

### POST /identify

Identifies and links contacts based on email or phoneNumber.

**Request Body:**
```json
{
  "email": "user@example.com",
  "phoneNumber": "1234567890"
}
```

At least one of `email` or `phoneNumber` must be provided.

**Response:**
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["primary@example.com", "secondary@example.com"],
    "phoneNumbers": ["1234567890"],
    "secondaryContactIds": [23]
  }
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "ok"
}
```

## Database

The service uses SQLite with a `Contact` table. The database file (`dev.db`) will be created automatically in the `prisma/` directory when you run migrations.

## Project Structure

```
Assignment/
├── src/
│   ├── controllers/    # Request handlers
│   ├── services/       # Business logic
│   ├── routes/         # Route definitions
│   ├── types/          # TypeScript types
│   └── app.ts          # Express app setup
├── prisma/
│   └── schema.prisma   # Database schema
└── dist/               # Compiled JavaScript (generated)
```

