# Backend Developer Quick Start

**Get up and running in 30 minutes**

---

## 🚀 Step 1: Clone & Setup (5 min)

```bash
# Already have the frontend in new_design/
cd new_design

# Create backend directory
mkdir -p backend
cd backend

# Initialize Node.js project
npm init -y

# Install core dependencies
npm install express cors dotenv
npm install pg redis ioredis
npm install ethers
npm install @circle-fin/cctp-sdk
npm install openai
npm install jsonwebtoken
npm install --save-dev typescript @types/node @types/express ts-node nodemon
```

---

## 🗄️ Step 2: Database Setup (10 min)

```bash
# Install PostgreSQL (if not installed)
brew install postgresql@14  # macOS
# or: apt-get install postgresql  # Linux

# Start PostgreSQL
brew services start postgresql

# Create database
createdb zyn_bonds

# Create tables (copy SQL from BACKEND_IMPLEMENTATION_GUIDE.md)
psql zyn_bonds < schema.sql
```

**schema.sql** (minimal for demo):
```sql
CREATE TABLE issuers (
  issuer_id VARCHAR(64) PRIMARY KEY,
  wallet_address VARCHAR(42) UNIQUE NOT NULL,
  legal_name VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'verified',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE bonds (
  bond_id VARCHAR(64) PRIMARY KEY,
  issuer_id VARCHAR(64) REFERENCES issuers(issuer_id),
  series_name VARCHAR(255) NOT NULL,
  currency VARCHAR(10) NOT NULL,
  principal_per_unit DECIMAL(20, 6) NOT NULL,
  units_offered INTEGER NOT NULL,
  units_subscribed INTEGER DEFAULT 0,
  coupon_rate_bps INTEGER NOT NULL,
  tenor_days INTEGER NOT NULL,
  status VARCHAR(20) DEFAULT 'listed',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE subscriptions (
  subscription_id VARCHAR(64) PRIMARY KEY,
  bond_id VARCHAR(64) REFERENCES bonds(bond_id),
  investor_wallet VARCHAR(42) NOT NULL,
  units INTEGER NOT NULL,
  nft_token_ids TEXT[],
  tx_hash VARCHAR(66),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE audit_logs (
  log_id VARCHAR(64) PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  actor_wallet VARCHAR(42),
  target_entity_id VARCHAR(64),
  event_data JSONB,
  timestamp TIMESTAMP DEFAULT NOW()
);
```

---

## ⚡ Step 3: Minimal API Server (10 min)

**server.ts**:
```typescript
import express from 'express'
import cors from 'cors'
import { Pool } from 'pg'

const app = express()
const port = 4000

// Database connection
const db = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost/zyn_bonds'
})

app.use(cors())
app.use(express.json())

// Health check
app.get('/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// List bonds
app.get('/v1/yield/bonds', async (req, res) => {
  try {
    const { status = 'listed' } = req.query
    const result = await db.query(
      'SELECT * FROM bonds WHERE status = $1 ORDER BY created_at DESC',
      [status]
    )
    res.json({
      success: true,
      data: { bonds: result.rows }
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Register issuer
app.post('/v1/yield/issuer/register', async (req, res) => {
  try {
    const { issuer_wallet, legal_name } = req.body
    const issuer_id = `issuer_${Date.now()}`
    
    await db.query(
      'INSERT INTO issuers (issuer_id, wallet_address, legal_name) VALUES ($1, $2, $3)',
      [issuer_id, issuer_wallet, legal_name]
    )
    
    res.json({
      success: true,
      data: { issuer_id, wallet_address: issuer_wallet, status: 'verified' }
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Issue bond
app.post('/v1/yield/bonds/issue', async (req, res) => {
  try {
    const {
      issuer_id,
      series_name,
      currency,
      principal_per_unit,
      units_offered,
      coupon_rate_bps,
      tenor_days
    } = req.body
    
    const bond_id = `bond_${Date.now()}`
    
    await db.query(
      `INSERT INTO bonds (
        bond_id, issuer_id, series_name, currency,
        principal_per_unit, units_offered, coupon_rate_bps, tenor_days
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [bond_id, issuer_id, series_name, currency, principal_per_unit, units_offered, coupon_rate_bps, tenor_days]
    )
    
    res.json({
      success: true,
      data: { bond_id, status: 'listed' }
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Subscribe to bond
app.post('/v1/yield/bonds/:bondId/subscribe', async (req, res) => {
  try {
    const { bondId } = req.params
    const { investor_wallet, units } = req.body
    
    const subscription_id = `sub_${Date.now()}`
    const nft_ids = Array.from({ length: units }, (_, i) => `${12345 + i}`)
    
    await db.query(
      'INSERT INTO subscriptions (subscription_id, bond_id, investor_wallet, units, nft_token_ids) VALUES ($1, $2, $3, $4, $5)',
      [subscription_id, bondId, investor_wallet, units, nft_ids]
    )
    
    await db.query(
      'UPDATE bonds SET units_subscribed = units_subscribed + $1 WHERE bond_id = $2',
      [units, bondId]
    )
    
    res.json({
      success: true,
      data: { subscription_id, nft_token_ids: nft_ids, status: 'confirmed' }
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Get investor positions
app.get('/v1/yield/positions/:wallet', async (req, res) => {
  try {
    const { wallet } = req.params
    const result = await db.query(
      `SELECT s.*, b.series_name, b.currency, b.coupon_rate_bps 
       FROM subscriptions s 
       JOIN bonds b ON s.bond_id = b.bond_id 
       WHERE s.investor_wallet = $1`,
      [wallet]
    )
    res.json({
      success: true,
      data: { positions: result.rows }
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

app.listen(port, () => {
  console.log(`🚀 Zyn API running on http://localhost:${port}`)
  console.log(`📊 Health: http://localhost:${port}/v1/health`)
})
```

---

## 🧪 Step 4: Test with Frontend (5 min)

```bash
# Terminal 1: Start backend
cd backend
npx ts-node server.ts

# Terminal 2: Start frontend
cd new_design
npm run dev

# Browser: Open http://localhost:3000
# Try creating a bond and subscribing!
```

---

## 🎯 Next Steps

Once basic API works:

1. **Add Smart Contract Integration**
   - Use ethers.js to call BondVault contract
   - Listen to events
   - Update database on events

2. **Add Compliance Checks**
   - Integrate Elliptic API
   - Check wallet before subscription
   - Cache results

3. **Add Real-time Updates**
   - Set up WebSocket
   - Push activity events
   - Update connected clients

4. **Add AI Assistant**
   - Integrate OpenAI
   - Build context from database
   - Return smart responses

---

## 📚 Full Documentation

See detailed guides:
- `BACKEND_IMPLEMENTATION_GUIDE.md` - Complete spec
- `API_FLOW_DIAGRAM.md` - Visual flows
- `BACKEND_CHECKLIST.md` - Task tracker

---

## 💡 Pro Tips

**Development:**
- Use `nodemon` for auto-restart on file changes
- Enable CORS for local development
- Use Postman to test endpoints before wiring to frontend
- Check frontend console for API errors

**Database:**
- Use transactions for multi-step operations
- Index frequently queried columns
- Use connection pooling

**Smart Contracts:**
- Deploy to ARC Testnet first
- Get testnet USDC from faucet
- Test each function before integrating

**Debugging:**
- Log all requests with timestamps
- Return detailed error messages in development
- Use `console.log` liberally
- Test each endpoint with curl/Postman first

---

**Questions? Check the main implementation guide or ask the team!** 🙋‍♂️

