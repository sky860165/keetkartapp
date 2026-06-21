# 🚀 Keetkart Advanced - AI-Powered E-commerce Marketplace

> **Amazon/Flipkart level** marketplace with AI search, auto-suggestions, trending products, and complete admin control.

## ✨ AI Features (Automatic Everything!)

### 🤖 AI Smart Search
- **Natural Language Processing** - Understands "mobile under 15000", "best laptop for gaming"
- **Auto-Correction** - Fixes typos automatically ("moble" → "mobile")
- **Synonym Matching** - "fridge" finds "refrigerator", "shoes" finds "footwear"
- **Intent Detection** - Buy, Compare, Price, Info queries handled differently
- **Entity Extraction** - Brands, prices, colors, ratings auto-extracted
- **AI Ranking** - Results ranked by relevance, popularity, ratings

### 🔥 Trending (Auto-Updated)
- **Trending Products** - Real-time based on last 24h sales
- **Trending Searches** - What users are searching right now
- **Trending Categories** - Hot categories this week
- **Auto-Cache** - Updates every 5-10 minutes automatically

### 💡 Smart Suggestions
- **Auto-Complete** - Suggestions as you type (products, brands, categories)
- **Related Searches** - "People also searched for..."
- **AI Filters** - Smart price ranges, brand suggestions
- **Personalized** - Based on user history

### 🎯 Recommendations
- **Home Feed** - Personalized product recommendations
- **Similar Products** - "You may also like..."
- **Frequently Bought Together** - Amazon-style bundle suggestions
- **Recently Viewed** - Smart browsing history

## 🏗️ Architecture

```
keetkart-advanced/
├── src/
│   ├── config/           # Database, Redis, Queue
│   ├── constants/        # HTTP codes, Messages
│   ├── controllers/      # API handlers
│   ├── middleware/       # Auth, Security, Rate Limit
│   ├── models/           # User, Seller, Product, Order, etc.
│   ├── routes/           # API endpoints
│   ├── services/         # Business logic + AI
│   ├── utils/            # Security, Fraud, Logger
│   ├── validators/       # Request validation
│   ├── jobs/             # Background tasks
│   ├── queues/           # Bull queue workers
│   └── scripts/          # Seed, Admin creation
├── tests/
└── docs/
```

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your credentials

# 3. Create admin (YOU)
npm run seed:admin

# 4. Seed AI data (auto-generates everything!)
npm run seed

# 5. Start server
npm run dev        # Development
npm run cluster    # Production (multi-core)
```

## 🔑 Admin APIs (Full Control)

```
GET    /api/v2/admin/dashboard          # Real-time stats
GET    /api/v2/admin/users              # All users
PATCH  /api/v2/admin/users/:id          # Ban/unban/role change
DELETE /api/v2/admin/users/:id          # Delete user

GET    /api/v2/admin/sellers            # All sellers
PATCH  /api/v2/admin/sellers/:id/verify # Approve/reject seller
PATCH  /api/v2/admin/sellers/:id/suspend # Suspend seller

GET    /api/v2/admin/products           # All products
PATCH  /api/v2/admin/products/:id/approve
PATCH  /api/v2/admin/products/:id/reject

GET    /api/v2/admin/orders             # All orders
GET    /api/v2/admin/fraud/pending      # Fraud review queue

PATCH  /api/v2/admin/settings           # Change platform settings
```

## 🔥 AI Search APIs

```
GET /api/v2/search?q=mobile under 15000&page=1
GET /api/v2/search/suggestions?q=mob
GET /api/v2/search/trending
GET /api/v2/search/trending-products
GET /api/v2/search/trending-categories
GET /api/v2/search/recommendations
GET /api/v2/search/similar/:productId
GET /api/v2/search/frequently-bought/:productId
```

## 🏪 Seller APIs

```
POST   /api/v2/sellers/register         # Become a seller
GET    /api/v2/sellers/dashboard        # Seller analytics
GET    /api/v2/sellers/analytics?period=30d
PATCH  /api/v2/sellers/profile
POST   /api/v2/sellers/documents        # Upload GST/PAN
```

## 🛒 Buyer APIs

```
GET    /api/v2/home                     # AI home page
GET    /api/v2/home/feed                # Personalized feed
GET    /api/v2/products                 # Browse products
GET    /api/v2/products/:id             # Product with AI recommendations
POST   /api/v2/cart/items               # Add to cart
POST   /api/v2/orders                   # Place order
POST   /api/v2/reviews/product/:id      # Write review
```

## 🔒 Security Features

- ✅ JWT + Refresh Tokens
- ✅ 2FA (TOTP + Backup Codes)
- ✅ Device Fingerprinting
- ✅ Session Management
- ✅ Rate Limiting (Multi-tier)
- ✅ IP Blocking
- ✅ SQL Injection Protection
- ✅ XSS Protection
- ✅ MongoDB Sanitization
- ✅ HPP Protection
- ✅ Fraud Detection System
- ✅ Request Sanitization
- ✅ Threat Detection
- ✅ Audit Logging

## 💳 Payment Methods

- 💳 Credit/Debit Cards (Stripe)
- 📱 UPI (Razorpay)
- 🏦 Net Banking
- 👛 Wallets
- 💰 Cash on Delivery
- 📦 EMI
- 🔄 PayLater

## 📊 AI Analytics

- Real-time trending products
- Search analytics
- User behavior tracking
- Fraud score calculation
- Personalized recommendations
- Seller performance metrics

## 🛠️ Tech Stack

- **Backend:** Node.js 20+, Express
- **Database:** MongoDB with Mongoose
- **Cache:** Redis
- **Queue:** Bull (Background jobs)
- **Auth:** JWT, bcrypt, speakeasy (2FA)
- **Payments:** Stripe, Razorpay, PayPal
- **Search:** AI-powered with NLP
- **Security:** Helmet, Rate Limit, Fraud Detection

## 📝 License

MIT License - Keetkart Technologies

---

**Built for Global Scale** 🌍 | **AI-Powered** 🤖 | **Hack-Proof** 🔒
