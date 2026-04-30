# LocalPay Hub

**Multi-Merchant Agent-Based Liquidity Payment System**

A high-performance SaaS platform for high-risk platforms (betting/trading) that uses local payment methods and agent-based manual transfers — **no hosted checkout page**.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    LocalPay Hub                         │
│                                                         │
│  Merchant Platform    →   API    →   Agent Router       │
│  (displays details)       ↕          ↕                  │
│                       Database   Agent (confirms)       │
│                           ↕                             │
│                      Webhook → Merchant Callback        │
└─────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Cache | Redis |
| Real-time | Socket.IO |
| Frontend | React + TypeScript + Vite |
| Styling | Tailwind CSS (dark purple/blue theme) |
| Charts | Recharts |
| Auth | JWT + HMAC |

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+

### 1. Clone & Configure
```bash
git clone <repo>
cd localpay-hub

# Backend
cp backend/.env.example backend/.env
# Edit backend/.env with your values
```

### 2. Start with Docker
```bash
docker-compose up -d
```

### 3. Or Start Manually

**Backend:**
```bash
cd backend
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@localpayhub.com | Admin@123456 |
| Agent | agent1@localpayhub.com | Agent@123456 |
| Merchant | merchant1@localpayhub.com | Merchant@123456 |

---

## API Reference

### Get Agent Payment Details
```http
GET /api/get-agent?country=DZ&payment_method=DZ_BARIDIMOB&amount=10000
X-Api-Key: <merchant_api_key>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "agent_id": "...",
    "agent_name": "Ahmed Benali",
    "wallet_id": "...",
    "account_number": "0799123456",
    "account_name": "Ahmed B.",
    "payment_method": "BaridiMob",
    "instructions": "Transfer to this account...",
    "expires_in": 1800
  }
}
```

### Submit Payment
```http
POST /api/submit-payment
X-Api-Key: <merchant_api_key>
Content-Type: application/json

{
  "order_id": "your-unique-order-id",
  "player_id": "player123",
  "amount": 10000,
  "agent_id": "...",
  "wallet_id": "...",
  "payment_method": "DZ_BARIDIMOB",
  "country": "DZ"
}
```

### Webhook Payload
```json
{
  "event": "payment.update",
  "order_id": "TXN-ABC123",
  "external_order_id": "your-order-id",
  "player_id": "player123",
  "amount": 10000,
  "currency": "DZD",
  "status": "confirmed",
  "timestamp": 1704067200000
}
```
**Signature:** `X-LocalPay-Signature: HMAC-SHA256(payload, webhook_secret)`

---

## Supported Countries & Payment Methods

| Country | Methods |
|---------|---------|
| 🇩🇿 Algeria | BaridiMob, CCP Transfer |
| 🇲🇦 Morocco | CIH Bank, Attijariwafa, WafaCash, CashPlus, Inwi Money |
| 🇪🇬 Egypt | Vodafone Cash, Orange Money, Etisalat Cash, Fawry, Bank Transfer |
| 🇱🇾 Libya | Libyana Mobile Money, Almadar, Bank Transfer |
| 🇲🇷 Mauritania | Bankily, Masrvi, Sadad |
| 🇮🇶 Iraq | ZainCash, AsiaHawala, FastPay, NassWallet |

---

## Security Features

- JWT authentication with role-based access control
- HMAC-SHA256 webhook signature verification
- API key authentication for merchants
- Rate limiting (global + per-endpoint)
- Helmet.js security headers
- Anti-duplicate transaction protection
- Agent balance depletion safeguards

## Commission System

Priority order (highest wins):
1. Merchant + Country + Payment Method
2. Merchant + Country
3. Merchant Only
4. Country Only
5. Global Default

## License

Proprietary — LocalPay Hub
