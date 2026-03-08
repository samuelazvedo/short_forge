# API Reference

Base URL (local): `http://localhost:5050`
Base URL (prod): `https://go.yourdomain.com`

---

## Authentication

Protected endpoints require a `Bearer` token in the `Authorization` header.

```
Authorization: Bearer <token>
```

Obtain a token via `POST /auth/login`. Tokens are valid for **60 minutes**.

---

## Endpoints

### POST /auth/login

Authenticate and receive a JWT token.

**No auth required.**

**Request**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response `200 OK`**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response `401 Unauthorized`**
```json
{ }
```

---

### GET /

Health check.

**No auth required.**

**Response `200 OK`**
```json
{ "status": "ok" }
```

---

### GET /{code}

Redirect to the original URL.

**No auth required.**

| Parameter | Location | Description            |
|-----------|----------|------------------------|
| `code`    | Path     | Short link code        |

**Response `302 Found`**
```
Location: https://www.google.com
```

**Response `404 Not Found`** — code not found, inactive, or expired.

---

### POST /api/links

Create a new short link.

**Auth required.**

**Request**
```json
{
  "originalUrl": "https://www.example.com",   // required — must be a valid absolute URL
  "customCode": "my-code",                     // optional — custom short code
  "expiresAt": "2026-12-31T23:59:59Z",         // optional — must be in the future
  "isActive": true,                            // optional — defaults to true
  "createdBy": "samuel"                        // optional — creator label
}
```

**Response `201 Created`**
```json
{
  "code": "my-code",
  "originalUrl": "https://www.example.com",
  "createdAt": "2026-03-08T17:00:00.000Z",
  "expiresAt": "2026-12-31T23:59:59.000Z",
  "isActive": true,
  "clicks": 0,
  "createdBy": "samuel",
  "lastAccessedAt": null
}
```

**Response `400 Bad Request`** — invalid URL or past expiration date.
```json
{ "message": "OriginalUrl must be a valid absolute URL." }
```

**Response `409 Conflict`** — custom code already taken.
```json
{ "message": "The code 'my-code' is already taken." }
```

**Response `401 Unauthorized`** — missing or invalid token.
```json
{ "message": "Missing or invalid Authorization header." }
```

---

### GET /api/links

List all short links.

**Auth required.**

| Parameter | Location | Default | Description           |
|-----------|----------|---------|-----------------------|
| `limit`   | Query    | `50`    | Max number of results |

**Response `200 OK`**
```json
[
  {
    "code": "google",
    "originalUrl": "https://www.google.com",
    "createdAt": "2026-03-08T17:00:00.000Z",
    "expiresAt": null,
    "isActive": true,
    "clicks": 42,
    "createdBy": "samuel",
    "lastAccessedAt": "2026-03-08T18:30:00.000Z"
  }
]
```

---

### GET /api/links/{code}

Get details for a specific link.

**Auth required.**

| Parameter | Location | Description     |
|-----------|----------|-----------------|
| `code`    | Path     | Short link code |

**Response `200 OK`**
```json
{
  "code": "google",
  "originalUrl": "https://www.google.com",
  "createdAt": "2026-03-08T17:00:00.000Z",
  "expiresAt": null,
  "isActive": true,
  "clicks": 42,
  "createdBy": "samuel",
  "lastAccessedAt": "2026-03-08T18:30:00.000Z"
}
```

**Response `404 Not Found`** — code does not exist.

---

### DELETE /api/links/{code}

Disable a link (sets `isActive = false`). The link is kept in the database.

**Auth required.**

| Parameter | Location | Description     |
|-----------|----------|-----------------|
| `code`    | Path     | Short link code |

**Response `204 No Content`** — link disabled.

**Response `404 Not Found`** — code does not exist.

---

### POST /api/links/{code}/expire

Immediately expire a link by setting `ExpiresAt` to now. The link stops accepting redirects.

**Auth required.**

| Parameter | Location | Description     |
|-----------|----------|-----------------|
| `code`    | Path     | Short link code |

**Response `204 No Content`** — link expired.

**Response `404 Not Found`** — code does not exist.

---

## LinkDto Schema

All link responses follow this shape:

| Field            | Type              | Description                            |
|------------------|-------------------|----------------------------------------|
| `code`           | `string`          | Short code identifier                  |
| `originalUrl`    | `string`          | Destination URL                        |
| `createdAt`      | `string` (ISO 8601) | Creation timestamp                   |
| `expiresAt`      | `string \| null`  | Expiration timestamp (null = forever)  |
| `isActive`       | `boolean`         | Whether redirects are accepted         |
| `clicks`         | `number`          | Total redirect count                   |
| `createdBy`      | `string \| null`  | Creator label                          |
| `lastAccessedAt` | `string \| null`  | Last redirect timestamp                |

---

## Error Responses

| Status | Meaning                                           |
|--------|---------------------------------------------------|
| `400`  | Invalid request body (bad URL, past expiry, etc.) |
| `401`  | Missing, invalid, or expired JWT token            |
| `404`  | Short link code not found                         |
| `409`  | Custom code already exists                        |
| `500`  | Server error (check logs)                         |

Error body format:
```json
{ "message": "Human readable description." }
```

---

## HTTP Client (Rider)

The file `src/ShortForge.Api/ShortForge.http` contains ready-to-run requests for all endpoints.

Usage in Rider:
1. Run the **Login** request (`# @name login`)
2. The token is captured automatically into `{{login.response.body.token}}`
3. All other requests use `@token = {{login.response.body.token}}` — no manual copy needed
