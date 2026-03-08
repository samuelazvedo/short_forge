# Architecture

## AWS System Diagram

```
                            ┌─────────────────────────────────────────────────────┐
                            │                      AWS Cloud                       │
                            │                                                      │
  Browser / App             │   Route 53                                           │
       │                    │   ┌──────────────────────────────┐                   │
       ├── go.domain.com ───┼──►│ A alias → CloudFront API     │                   │
       │                    │   └──────────────┬───────────────┘                   │
       └── admin.domain.com─┼──►│ A alias → CloudFront Admin   │                   │
                            │   └──────────────┬───────────────┘                   │
                            │                  │                                    │
                            │   CloudFront                                          │
                            │   ┌─────────────▼──────────────┐                    │
                            │   │  Distribution: API          │                    │
                            │   │  - HTTPS redirect           │                    │
                            │   │  - Forward all headers      │                    │
                            │   │  - All HTTP methods         │                    │
                            │   └─────────────┬──────────────┘                    │
                            │                 │                                    │
                            │   ┌─────────────▼──────────────┐                    │
                            │   │  Distribution: Admin        │                    │
                            │   │  - HTTPS redirect           │                    │
                            │   │  - GET/HEAD only (cached)   │                    │
                            │   └─────────────┬──────────────┘                    │
                            │                 │                    │                │
                            │        API path │            Admin path               │
                            │                 │                    │                │
                            │   ┌─────────────▼────────┐  ┌───────▼───────────┐   │
                            │   │  ALB (port 80)        │  │  S3 Bucket        │   │
                            │   │  shortforge-alb       │  │  (static website) │   │
                            │   │  Health: GET /        │  │  index.html SPA   │   │
                            │   └─────────────┬─────────┘  └───────────────────┘   │
                            │                 │                                     │
                            │   ┌─────────────▼─────────────────────────────────┐  │
                            │   │  ECS Fargate Cluster: shortforge-cluster       │  │
                            │   │                                                 │  │
                            │   │  Task: shortforge-api (256 CPU / 512 MB)       │  │
                            │   │  Container port: 8080                          │  │
                            │   │  Image: <ecr-uri>/shortforge-api:latest        │  │
                            │   │                                                 │  │
                            │   │  IAM: Task Execution Role                      │  │
                            │   │       AmazonECSTaskExecutionRolePolicy         │  │
                            │   └─────────────┬─────────────────────────────────┘  │
                            │                 │                                     │
                            │   ┌─────────────▼─────────────────────────────────┐  │
                            │   │  DynamoDB Table: ShortLinks                    │  │
                            │   │                                                 │  │
                            │   │  Hash key:  Code (String)                      │  │
                            │   │  TTL attr:  Ttl (Unix timestamp)               │  │
                            │   │  Billing:   PAY_PER_REQUEST                    │  │
                            │   └────────────────────────────────────────────────┘  │
                            │                                                      │
                            │   VPC: 10.0.0.0/16                                   │
                            │   ├── public-subnet-0 (AZ-a)                         │
                            │   └── public-subnet-1 (AZ-b)                         │
                            └─────────────────────────────────────────────────────┘
```

---

## Request Flow

### Public Redirect (`GET /{code}`)

```
User → go.domain.com/abc123
  → Route53 A alias
  → CloudFront (API distribution)
  → ALB :80
  → ECS Task :8080
  → RedirectEndpoint
  → DynamoDB GetItem(Code="abc123")
  → check: IsActive=true, ExpiresAt > now
  → DynamoDB UpdateItem(Clicks+1, LastAccessedAt=now)
  → HTTP 302 Location: <originalUrl>
  → User browser follows redirect
```

### Authenticated API (`POST /api/links`)

```
Admin Frontend → POST /api/links
  → Vite proxy (dev) OR CloudFront (prod)
  → ALB :80
  → ECS Task :8080
  → JwtMiddleware
      → extract Bearer token
      → validate: signature, issuer, audience, expiration
  → LinksEndpoint
  → LinkService.CreateAsync()
      → validate URL, expiration
      → generate 7-char alphanumeric code
      → DynamoDB PutItem (condition: attribute_not_exists(Code))
      → retry up to 5x on collision
  → HTTP 201 Created + LinkDto
```

### Login (`POST /auth/login`)

```
Admin Frontend → POST /auth/login { username, password }
  → JwtMiddleware (skips — not /api/links path)
  → AuthEndpoint
  → TokenService.GenerateToken()
      → compare username/password with JwtOptions config
      → sign JWT (HS256, exp=60min)
  → HTTP 200 { token: "eyJ..." }
  → Frontend stores token in localStorage(sf_token)
```

---

## Terraform Modules

```
root
├── network        VPC, subnets, internet gateway, route tables
├── dynamodb       ShortLinks table with TTL
├── alb            ALB, target group, listener, security group
├── ecs            Cluster, task definition, service, IAM execution role
├── s3             Admin bucket with public read + SPA routing
├── cloudfront     API distribution (ALB) + Admin distribution (S3)
├── route53        go.{zone} and admin.{zone} alias A records
├── iam            (additional role policies if needed)
└── cloudwatch     Logs and alarms
```

### Module Dependencies

```
network ──► alb ──► ecs
        └──────────►┘
dynamodb (independent)
alb      ──► cloudfront ──► route53
s3       ──► cloudfront
```

---

## DynamoDB Schema

Table name: `ShortLinks`

| Attribute      | Type   | Description                                  |
|----------------|--------|----------------------------------------------|
| `Code`         | String | **Hash key.** Short URL code (e.g. `abc123`) |
| `OriginalUrl`  | String | Destination URL                              |
| `CreatedAt`    | String | ISO 8601 timestamp                           |
| `IsActive`     | Bool   | Whether the link accepts redirects           |
| `Clicks`       | Number | Total redirect count                         |
| `ExpiresAt`    | String | ISO 8601 expiration timestamp (optional)     |
| `Ttl`          | Number | Unix epoch seconds — used by DynamoDB TTL    |
| `CreatedBy`    | String | Creator identifier (optional)                |
| `LastAccessedAt` | String | ISO 8601 last redirect timestamp (optional) |

**TTL**: When `ExpiresAt` is set, DynamoDB automatically deletes the item after the `Ttl` epoch seconds passes (eventual deletion, usually within 48h).

---

## Security

| Concern             | Implementation                                              |
|---------------------|-------------------------------------------------------------|
| API Authentication  | JWT Bearer (HS256), validated on every `/api/links` request |
| Token storage       | `localStorage` (`sf_token`) in the browser                  |
| Token expiry        | 60 minutes (configurable)                                   |
| DynamoDB access     | IAM Task Execution Role (no static credentials in ECS)      |
| HTTPS               | CloudFront enforces HTTPS via `redirect-to-https`           |
| Write protection    | DynamoDB conditional expressions prevent overwrites         |
| Reserved keywords   | `Ttl` aliased as `#ttl` in UpdateExpression                 |

### Production Secrets Checklist

- [ ] Replace `Jwt:SigningKey` with a secret from AWS Secrets Manager or SSM Parameter Store
- [ ] Replace `Jwt:AdminPassword` with a strong password or move to Cognito
- [ ] Remove `DynamoDb:ServiceUrl` (only used locally)
- [ ] Enable CloudWatch logging for ECS tasks
- [ ] Enable DynamoDB point-in-time recovery (PITR)

---

## Network

```
VPC: 10.0.0.0/16
├── public-subnet-0: 10.0.0.0/20   (AZ-a)
└── public-subnet-1: 10.0.16.0/20  (AZ-b)

Internet Gateway: shortforge-igw
Route table: 0.0.0.0/0 → IGW

Security Groups:
├── alb-sg:     ingress 0.0.0.0/0:80,  egress *
└── service-sg: ingress 0.0.0.0/0:8080, egress *
```

> The ECS tasks run in public subnets with public IPs. For production, move tasks to private subnets with a NAT Gateway and restrict ALB security group to CloudFront IP ranges only.

---

## DNS

| Record               | Type | Target                            |
|----------------------|------|-----------------------------------|
| `go.domain.com`      | A    | CloudFront API distribution alias |
| `admin.domain.com`   | A    | CloudFront Admin distribution alias |

CloudFront hosted zone ID (alias): `Z2FDTNDATAQYW2` (global, fixed value).

---

## Local vs Production

| Setting                  | Local Dev              | Production (ECS)             |
|--------------------------|------------------------|------------------------------|
| Port                     | 5050                   | 8080                         |
| DynamoDB endpoint        | `http://localhost:8000` | AWS regional endpoint (IAM) |
| DynamoDB credentials     | `local / local`        | ECS task IAM role            |
| JWT enabled              | `true`                 | `true`                       |
| Swagger UI               | Enabled (Development)  | Disabled (Production env)    |
| Frontend proxy           | Vite proxy             | CloudFront behavior          |
