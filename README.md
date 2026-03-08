# ShortForge

URL shortener with an admin dashboard, JWT authentication, and AWS-native infrastructure.

---

## Stack

| Layer          | Technology                       |
|----------------|----------------------------------|
| API            | .NET 9 · ASP.NET Core Minimal API |
| Database       | Amazon DynamoDB (on-demand)      |
| Auth           | JWT Bearer (HS256)               |
| Container      | Docker · ECS Fargate             |
| CDN            | Amazon CloudFront                |
| Load Balancer  | Application Load Balancer (ALB)  |
| DNS            | Amazon Route 53                  |
| Static Hosting | Amazon S3                        |
| Frontend       | React 18 · TypeScript · Vite     |
| IaC            | Terraform ≥ 1.5                  |

---

## Repository Layout

```
ShortForge/
├── src/
│   ├── ShortForge.Api/          # ASP.NET Core API
│   │   ├── Auth/                # JWT middleware + token service
│   │   ├── Endpoints/           # Minimal API route handlers
│   │   ├── Infrastructure/      # DynamoDB repository
│   │   ├── Models/              # Domain entities
│   │   ├── Services/            # Business logic
│   │   ├── appsettings.json
│   │   ├── Program.cs
│   │   └── ShortForge.http      # Rider HTTP Client requests
│   ├── ShortForge.Contracts/    # Shared DTOs
│   └── ShortForge.sln
├── frontend-admin/              # React admin panel
│   └── src/
│       ├── api/                 # HTTP client
│       ├── components/          # UI components
│       ├── contexts/            # Auth context
│       └── pages/               # Login, Dashboard, Links
├── infra/
│   └── terraform/
│       ├── main.tf              # Root module
│       ├── variables.tf
│       ├── outputs.tf
│       └── modules/
│           ├── alb/             # Application Load Balancer
│           ├── cloudfront/      # CloudFront distributions
│           ├── cloudwatch/      # Monitoring
│           ├── dynamodb/        # ShortLinks table
│           ├── ecs/             # Fargate cluster + service
│           ├── iam/             # Roles and policies
│           ├── network/         # VPC + subnets
│           ├── route53/         # DNS records
│           └── s3/              # Admin static hosting
└── Dockerfile
```

---

## Local Development

### Prerequisites

- .NET 9 SDK
- Docker (for DynamoDB Local)
- Node.js 20+ (frontend)
- AWS CLI (to manage DynamoDB Local tables)

### 1 — Start DynamoDB Local

```bash
docker run -d --name dynamodb-local -p 8000:8000 amazon/dynamodb-local

# Create table using local credentials
AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local \
  aws dynamodb create-table \
    --table-name ShortLinks \
    --attribute-definitions AttributeName=Code,AttributeType=S \
    --key-schema AttributeName=Code,KeyType=HASH \
    --billing-mode PAY_PER_REQUEST \
    --endpoint-url http://localhost:8000 \
    --region us-east-1
```

### 2 — Run the API

```bash
dotnet run --project src/ShortForge.Api/ShortForge.Api.csproj
# Listening on http://localhost:5050
```

> **Note:** Port 5000 is reserved by macOS AirPlay Receiver. The app defaults to **5050**.

### 3 — Run the Frontend

```bash
cd frontend-admin
npm install
npm run dev
# Listening on http://localhost:5173
# Vite proxies /api and /auth → http://localhost:5050
```

### Default credentials

| Field    | Value      |
|----------|------------|
| Username | `admin`    |
| Password | `admin123` |

---

## API Reference

Full reference: [`docs/API.md`](docs/API.md)

### Quick reference

| Method   | Path                        | Auth | Description            |
|----------|-----------------------------|------|------------------------|
| `POST`   | `/auth/login`               | No   | Get JWT token          |
| `GET`    | `/`                         | No   | Health check           |
| `GET`    | `/{code}`                   | No   | Redirect to origin URL |
| `POST`   | `/api/links`                | Yes  | Create short link      |
| `GET`    | `/api/links`                | Yes  | List links             |
| `GET`    | `/api/links/{code}`         | Yes  | Get link details       |
| `DELETE` | `/api/links/{code}`         | Yes  | Disable link           |
| `POST`   | `/api/links/{code}/expire`  | Yes  | Expire link now        |

---

## Configuration

All settings come from `appsettings.json` and can be overridden via environment variables.

```json
{
  "Urls": "http://localhost:5050",
  "Jwt": {
    "Enabled": true,
    "Issuer": "shortforge",
    "Audience": "shortforge-api",
    "SigningKey": "<min 32 chars>",
    "ExpirationMinutes": 60,
    "AdminUsername": "admin",
    "AdminPassword": "admin123"
  },
  "DynamoDb": {
    "TableName": "ShortLinks",
    "Region": "us-east-1",
    "ServiceUrl": "http://localhost:8000"   // omit in production
  }
}
```

> In production, inject secrets via ECS Task environment variables or AWS Secrets Manager. Remove `DynamoDb:ServiceUrl` to use the real AWS endpoint with IAM role credentials.

---

## Docker

```bash
# Build
docker build -t shortforge-api .

# Run
docker run -p 8080:8080 \
  -e Jwt__Enabled=true \
  -e Jwt__SigningKey=your-key-here \
  -e DynamoDb__Region=us-east-1 \
  -e DynamoDb__TableName=ShortLinks \
  shortforge-api
```

The image listens on port **8080**.

---

## Architecture

![AWS Architecture Diagram](docs/architecture.svg)

Full details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/API.md`](docs/API.md)

---

## Infrastructure

```bash
cd infra/terraform

terraform init
terraform plan -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars
```

Example `terraform.tfvars`:

```hcl
aws_region          = "us-east-1"
app_image           = "123456789.dkr.ecr.us-east-1.amazonaws.com/shortforge-api:latest"
dynamodb_table_name = "ShortLinks"
admin_bucket_name   = "shortforge-admin-prod"
zone_name           = "yourdomain.com"
```

After apply, the outputs will show:
- `cloudfront_api_domain` — API endpoint (maps to `go.yourdomain.com`)
- `cloudfront_admin_domain` — Admin panel (maps to `admin.yourdomain.com`)
- `alb_dns` — Internal ALB DNS

---

## Known Issues & Notes

- `Ttl` is a DynamoDB reserved keyword — must use `ExpressionAttributeNames` alias `#ttl` in update expressions.
- DynamoDB Local isolates data per access key. Use `AWS_ACCESS_KEY_ID=local` both when creating tables and in the app config.
- `LinkDto` and `LinkDetailsDto` in Contracts are identical — candidates for unification.
- `MetricsService` is a placeholder with no implementation yet.
- ECS task has no auto-scaling configured (desired count = 1).
