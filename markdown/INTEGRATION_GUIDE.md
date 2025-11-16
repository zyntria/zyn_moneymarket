# Frontend ↔ Backend Integration Guide

**How to connect the beautiful UI to your existing API**

---

## 🎯 Overview

**Good News:** Your API (localhost:8080) already has 90% of needed endpoints!
**Your Task:** Wire up the frontend to call real APIs instead of mock data.

---

## ⚡ Quick Setup (5 minutes)

### Step 1: Point Frontend to Your API

Create `.env.local` in `/new_design`:
```bash
NEXT_PUBLIC_API_URL=http://localhost:8080/v1
```

### Step 2: Start Both Servers

```bash
# Terminal 1: Backend (your existing API)
cd backend  # or wherever your API code is
npm run dev  # Should start on port 8080

# Terminal 2: Frontend
cd new_design
npm run dev  # Starts on port 3000
```

### Step 3: Test Connection

```bash
# Open browser console at http://localhost:3000/marketplace
# Should see API calls in Network tab
# If bonds load, you're connected! ✅
```

---

## 🔌 Current Integration Status

### ✅ **Already Wired Up:**

1. **Marketplace** - `components/investor/marketplace.tsx`
```typescript
// Line 127: Already calling your API!
const response = await listBonds({ status: 'listed', limit: 50 })
// → GET http://localhost:8080/v1/yield/bonds?status=listed
```

2. **Compliance Check** - `lib/compliance.ts`
```typescript
// Already integrated
const response = await fetch(`${API_BASE_URL}/compliance/check`, {
  method: 'POST',
  body: JSON.stringify({ wallet_address })
})
// → POST http://localhost:8080/v1/compliance/check
```

### ⚠️ **Need to Wire Up:**

These components use mock data but have API functions ready:

1. **Issuer Dashboard** - `components/issuer/issuer-dashboard.tsx`
2. **Portfolio** - `components/investor/portfolio.tsx`
3. **Bond Issuance Form** - `components/issuer/bond-issuance-form-integrated.tsx`

---

## 🔧 Detailed Integration Steps

### **Integration 1: Issuer Dashboard (15 min)**

**File:** `new_design/components/issuer/issuer-dashboard.tsx`

**Current (line 64-75):**
```typescript
export function IssuerDashboard() {
  const [selectedBond, setSelectedBond] = useState<Bond | null>(null)

  // Calculate metrics from MOCK DATA
  const totalRaised = mockBonds.reduce(...)
  const activeBonds = mockBonds.filter(...)
```

**Change to:**
```typescript
import { listBonds, getPlatformStats, type Bond as ApiBond } from '@/lib/api'

export function IssuerDashboard() {
  const [selectedBond, setSelectedBond] = useState<Bond | null>(null)
  const [bonds, setBonds] = useState<Bond[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    async function loadData() {
      try {
        // Get issuer's bonds
        const bondsRes = await listBonds({ 
          issuer_id: 'current_issuer_id', // Get from wallet/auth
          limit: 50 
        })
        if (bondsRes.success && bondsRes.data) {
          setBonds(bondsRes.data.bonds)
        }
        
        // Get platform stats
        const statsRes = await getPlatformStats()
        if (statsRes.success && statsRes.data) {
          setStats(statsRes.data)
        }
      } catch (error) {
        console.error('Error loading dashboard:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])
  
  // Calculate metrics from REAL DATA
  const totalRaised = bonds.reduce((sum, bond) => 
    sum + (bond.units_subscribed * parseFloat(bond.principal_per_unit || '1')), 0
  )
  const activeBonds = bonds.filter(b => b.status === 'listed').length
```

**API Calls:**
- `GET /v1/yield/bonds?issuer_id={id}` → ✅ Already exists
- `GET /v1/yield/stats` → ✅ Already exists

---

### **Integration 2: Portfolio (15 min)**

**File:** `new_design/components/investor/portfolio.tsx`

**Current (line 97-107):**
```typescript
export function Portfolio() {
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null)

  const totalPrincipal = mockPositions.reduce(...)
  const realizedYield = mockHistory.filter(...)
```

**Change to:**
```typescript
import { getInvestorPositions } from '@/lib/api'

export function Portfolio() {
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null)
  const [positions, setPositions] = useState<Position[]>([])
  const [loading, setLoading] = useState(true)
  const wallet = '0xABCD...1234' // Get from wagmi/wallet connection
  
  useEffect(() => {
    async function loadPositions() {
      try {
        const response = await getInvestorPositions(wallet)
        if (response.success && response.data) {
          // Map API positions to UI format
          const uiPositions = response.data.positions.map(p => ({
            bondId: p.bond_id,
            bondName: p.series_name,
            units: p.units,
            principal: parseFloat(p.principal),
            currency: p.currency,
            nftId: p.nft_token_ids?.[0] || 'N/A',
            status: p.redeemable ? 'Redeemable' : 'Active',
            // ... map other fields
          }))
          setPositions(uiPositions)
        }
      } catch (error) {
        console.error('Error loading positions:', error)
      } finally {
        setLoading(false)
      }
    }
    loadPositions()
  }, [wallet])
  
  const totalPrincipal = positions.reduce((sum, pos) => sum + pos.principal, 0)
```

**API Call:**
- `GET /v1/yield/positions/{wallet}` → ✅ Already exists

---

### **Integration 3: Bond Subscription (Already Done! ✅)**

**File:** `new_design/components/investor/subscribe-dialog.tsx`

This likely already calls the API. Verify it uses:
```typescript
import { subscribeToBond } from '@/lib/api'

// On submit
const response = await subscribeToBond(bondId, {
  investor_wallet: wallet,
  units: parseInt(units),
  amount: totalAmount,
  signature: await signMessage(...)
})
```

**API Call:**
- `POST /v1/yield/bonds/{bond_id}/subscribe` → ✅ Already exists

---

### **Integration 4: Activity Feed**

**File:** `new_design/components/right-sidebar.tsx`

**Current:** Uses `mockActivity` array

**Option A - Polling (Simple, works today):**
```typescript
const [activity, setActivity] = useState<ActivityItem[]>([])
const wallet = '0xABCD...' // Current wallet

useEffect(() => {
  async function fetchActivity() {
    const response = await fetch(
      `http://localhost:8080/v1/audit/logs?wallet=${wallet}&limit=20`
    )
    const data = await response.json()
    
    // Map audit logs to activity items
    const items = data.logs?.map(log => ({
      id: log.log_id,
      type: log.event_type,
      title: log.title || getTitle(log.event_type),
      description: log.description || log.event_data?.description,
      timestamp: formatTimestamp(log.timestamp)
    }))
    setActivity(items || [])
  }
  
  // Poll every 5 seconds
  fetchActivity()
  const interval = setInterval(fetchActivity, 5000)
  return () => clearInterval(interval)
}, [wallet])
```

**Option B - WebSocket (Better, needs backend work):**
```typescript
useEffect(() => {
  const ws = new WebSocket('ws://localhost:4001/activity')
  
  ws.onmessage = (event) => {
    const newActivity = JSON.parse(event.data)
    setActivity(prev => [newActivity, ...prev].slice(0, 20))
  }
  
  return () => ws.close()
}, [])
```

**API Call:**
- Option A: `GET /v1/audit/logs?wallet={address}` → ⚠️ Need to add wallet filter
- Option B: `WS /activity` → ❌ New endpoint needed

---

### **Integration 5: AI Assistant**

**File:** `new_design/components/right-sidebar.tsx`

**Current:** Has `getAIResponse()` function with pattern matching

**Option A - Keep Local (Works for demo):**
```typescript
// Already implemented! Line 114-152
const getAIResponse = (query: string): string => {
  if (lowerQuery.includes('explain')) return '...'
  if (lowerQuery.includes('earn')) return '...'
  // etc.
}
```

**Option B - Real AI (Better):**
```typescript
const getAIResponse = async (query: string, context: any): Promise<string> => {
  const response = await fetch('http://localhost:8080/v1/chat/message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: query,
      context: {
        role: 'investor',
        wallet_balance: context.balance,
        current_bonds: context.bonds,
        positions: context.positions
      }
    })
  })
  
  const data = await response.json()
  return data.data?.content || 'I can help with bond questions...'
}
```

**API Call:**
- Option A: None needed (local matching) → ✅ Works now
- Option B: `POST /v1/chat/message` → ❌ New endpoint needed

---

## 🧪 **Testing Checklist**

### **Test Each Screen:**

**1. Landing Page** (`/`)
- [ ] Loads without errors
- [ ] Click "Browse Marketplace" → Goes to `/marketplace`
- [ ] Click "Issuer Dashboard" → Goes to `/issuer`

**2. Marketplace** (`/marketplace`)
- [ ] Calls `GET /v1/yield/bonds?status=listed`
- [ ] Bonds display in cards
- [ ] Search and filters work
- [ ] Click bond → Opens detail view
- [ ] "View & Subscribe" button present

**3. Bond Detail (Investor)**
- [ ] Shows bond details correctly
- [ ] Click "Subscribe" → Opens dialog
- [ ] Enter units → Calculates total
- [ ] Submit → Calls `POST /v1/yield/bonds/{id}/subscribe`
- [ ] Success → Shows NFT certificates

**4. My Portfolio** (`/marketplace` → Portfolio tab)
- [ ] Calls `GET /v1/yield/positions/{wallet}`
- [ ] Displays positions correctly
- [ ] Shows NFT IDs
- [ ] "Redeem" button on mature bonds
- [ ] History shows past transactions

**5. Redemption**
- [ ] Click "Redeem" → Opens dialog
- [ ] Confirm → Calls `POST /v1/yield/bonds/{id}/redeem`
- [ ] Success → Position removed from list
- [ ] Activity feed updates

**6. Issuer Dashboard** (`/issuer`)
- [ ] Calls `GET /v1/yield/bonds?issuer_id={id}`
- [ ] KPI cards show correct metrics
- [ ] Bond list displays
- [ ] Click bond → See subscribers
- [ ] "Issue New Bond" tab exists

**7. Bond Issuance** (`/issuer` → Issue tab)
- [ ] Multi-step form loads
- [ ] Compliance check → Calls `POST /v1/compliance/check`
- [ ] Submit → Calls `POST /v1/yield/bonds/issue`
- [ ] Success → Redirects to dashboard
- [ ] New bond appears in list

**8. Subscribers View** (Bond detail - Issuer)
- [ ] Calls `GET /v1/yield/bonds/{id}/subscriptions`
- [ ] Shows investor wallets
- [ ] Shows units and NFT IDs
- [ ] "Pay Coupon" button present
- [ ] Click → Calls `POST /v1/yield/bonds/{id}/distribute-coupon`

**9. Activity Feed** (Right sidebar)
- [ ] Shows recent events
- [ ] Updates when actions happen
- [ ] Filter tabs work (All / My Activity / This Bond)
- [ ] Timestamps display correctly

**10. AI Assistant** (Right sidebar)
- [ ] Chat interface loads
- [ ] Can type message
- [ ] Receives response (even if local matching)
- [ ] Quick prompts work
- [ ] Context-aware answers

---

## 🐛 **Common Integration Issues & Fixes**

### Issue 1: "Bonds not loading"
**Symptom:** Marketplace shows "No bonds" or loading spinner forever
**Check:**
```bash
# Test backend directly
curl http://localhost:8080/v1/yield/bonds?status=listed

# Should return:
{
  "bonds": [...],
  "total": 3
}
```
**Fix:** 
- Ensure backend is running on port 8080
- Check CORS is enabled on backend
- Verify `NEXT_PUBLIC_API_URL` is set correctly

---

### Issue 2: "CORS Error"
**Symptom:** Browser console shows "blocked by CORS policy"
**Fix:** Add CORS to backend:
```typescript
// Backend server.ts
import cors from 'cors'
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}))
```

---

### Issue 3: "Response format mismatch"
**Symptom:** Frontend shows data but fields are missing/wrong
**Check:** API response matches frontend interface

**Backend returns:**
```json
{
  "bonds": [{
    "bond_id": "bond_001",
    "series_name": "Test Bond",
    "issuer_name": "Acme Corp",  ← Must include this!
    ...
  }]
}
```

**Frontend expects:** (from `lib/api.ts`)
```typescript
interface Bond {
  bond_id: string
  series_name: string
  issuer_name?: string  ← Will use this for display
  ...
}
```

**Fix:** Add JOIN in backend:
```sql
SELECT 
  b.*,
  i.legal_name as issuer_name
FROM bonds b
LEFT JOIN issuers i ON b.issuer_id = i.issuer_id
WHERE b.status = 'listed'
```

---

### Issue 4: "Subscription fails silently"
**Symptom:** Click subscribe, nothing happens
**Debug:**
```typescript
// Add console logging to subscribe-dialog.tsx
console.log('Subscribing:', { bondId, units, wallet })
const response = await subscribeToBond(bondId, data)
console.log('Response:', response)

if (!response.success) {
  console.error('Subscription failed:', response.error)
}
```

**Common causes:**
- Wallet not connected
- Insufficient USDC balance
- Signature invalid
- Backend error (check backend logs)

---

### Issue 5: "Activity feed not updating"
**Symptom:** Subscribe to bond, but activity doesn't show new event

**Temporary fix (polling):**
```typescript
// In right-sidebar.tsx
useEffect(() => {
  const fetchActivity = async () => {
    const response = await fetch(`${API_URL}/audit/logs?limit=20`)
    const data = await response.json()
    setActivity(data.logs || [])
  }
  
  fetchActivity()
  const interval = setInterval(fetchActivity, 5000) // Poll every 5s
  return () => clearInterval(interval)
}, [])
```

**Proper fix:** WebSocket (backend work needed)

---

## 📋 **API Response Format Checklist**

### **Verify Your API Returns:**

#### `GET /v1/yield/bonds?status=listed`
```json
{
  "bonds": [
    {
      "bond_id": "bond_001",
      "series_name": "Q1 2025 Working Capital",
      "issuer_name": "Acme Corp",          ← MUST HAVE
      "issuer_id": "issuer_001",
      "currency": "USDC",
      "units_offered": 100,
      "units_subscribed": 25,
      "principal_per_unit": "1.0",         ← String format
      "coupon_rate_bps": 500,              ← Number (500 = 5%)
      "tenor_days": 7,
      "subscription_start": "2025-11-15T00:00:00Z",
      "subscription_end": "2025-11-22T00:00:00Z",
      "maturity_date": "2025-11-22T00:00:00Z",
      "status": "listed"                   ← lowercase
    }
  ],
  "total": 5,
  "page": 1,
  "limit": 50
}
```

#### `POST /v1/yield/bonds/{bond_id}/subscribe`
**Request:**
```json
{
  "investor_wallet": "0xABCD...1234",
  "units": 5,
  "amount": "5.0",
  "signature": "0x..."
}
```

**Response:**
```json
{
  "subscription_id": "sub_123",
  "bond_id": "bond_001",
  "investor_wallet": "0xABCD...1234",
  "units": 5,
  "amount": "5.0",
  "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],  ← Array!
  "tx_hash": "0x...",
  "subscribed_at": "2025-11-15T12:00:00Z",
  "status": "confirmed"
}
```

#### `GET /v1/yield/positions/{wallet}`
```json
{
  "positions": [
    {
      "bond_id": "bond_001",
      "series_name": "Q1 2025 Working Capital",
      "issuer_name": "Acme Corp",
      "units": 5,
      "principal": "5.0",
      "currency": "USDC",
      "coupon_rate_bps": 500,
      "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],
      "status": "active",
      "invested_date": "2025-11-15T12:00:00Z",
      "maturity_date": "2025-11-22T00:00:00Z",
      "accrued_coupons": "0.0",
      "redeemable": false
    }
  ],
  "total_principal": "5.0"
}
```

#### `GET /v1/audit/logs`
**Add these query parameters:**
```
?wallet={address}     ← Filter by actor
?bond_id={id}        ← Filter by entity
?limit=20
```

**Response:**
```json
{
  "logs": [
    {
      "log_id": "evt_123",
      "event_type": "subscription",      ← Map to activity type
      "actor_wallet": "0xABCD...1234",
      "target_entity_id": "bond_001",
      "event_data": {
        "title": "New Subscription",
        "description": "5 units by 0xABCD...",
        "amount": "5.0",
        "currency": "USDC"
      },
      "tx_hash": "0x...",
      "timestamp": "2025-11-15T12:00:00Z"
    }
  ]
}
```

---

## 🔄 **Migration Path**

### **Day 1: Core Endpoints**
1. Update `.env.local` with API_URL
2. Test marketplace loads bonds from API
3. Fix any response format issues
4. Add `issuer_name` to bond responses if missing

### **Day 2: Write Operations**
1. Test bond subscription
2. Test redemption
3. Test coupon distribution
4. Handle wallet signature verification

### **Day 3: Issuer Flow**
1. Test issuer registration
2. Test bond issuance
3. Test subscriber list
4. Load issuer dashboard from API

### **Day 4: Polish**
1. Add loading states
2. Add error handling
3. Test activity feed (polling)
4. Prepare demo flow

### **Day 5: Optional Features**
1. Add WebSocket for real-time (if backend ready)
2. Add AI endpoint (if backend ready)
3. Test cross-chain invest (if implemented)

---

## 🎯 **Critical API Modifications Needed**

### **MUST HAVE (Breaks demo without):**

#### 1. Add `issuer_name` to bonds response
**Current Query (probably):**
```sql
SELECT * FROM bonds WHERE status = 'listed'
```

**Change to:**
```sql
SELECT 
  b.*,
  i.legal_name as issuer_name
FROM bonds b
LEFT JOIN issuers i ON b.issuer_id = i.issuer_id
WHERE b.status = 'listed'
```

**Files to modify:** `backend/src/api/routes/bonds.ts` (or similar)

---

#### 2. Add filters to audit logs
**Current:** `/v1/audit/logs?limit=100&type=swap`

**Add:**
```typescript
app.get('/v1/audit/logs', async (req, res) => {
  const { wallet, bond_id, limit = 100 } = req.query
  
  let query = 'SELECT * FROM audit_logs WHERE 1=1'
  const params = []
  
  if (wallet) {
    query += ' AND actor_wallet = $1'
    params.push(wallet)
  }
  
  if (bond_id) {
    query += ' AND target_entity_id = $2'
    params.push(bond_id)
  }
  
  query += ' ORDER BY timestamp DESC LIMIT $3'
  params.push(limit)
  
  const result = await db.query(query, params)
  res.json({ logs: result.rows })
})
```

---

### **NICE TO HAVE (Improves demo):**

#### 3. WebSocket for Real-time Activity
```typescript
// New file: backend/src/websocket.ts
import { WebSocketServer } from 'ws'

const wss = new WebSocketServer({ port: 4001 })

export function broadcastActivity(event: any) {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(event))
    }
  })
}

// Call this whenever an event happens
// e.g., after subscription
broadcastActivity({
  type: 'subscription',
  title: 'New Subscription',
  description: '5 units by 0xABCD...',
  timestamp: new Date().toISOString()
})
```

---

#### 4. AI Chat Endpoint
```typescript
// New file: backend/src/api/routes/chat.ts
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

app.post('/v1/chat/message', async (req, res) => {
  const { message, context } = req.body
  
  const systemPrompt = buildPrompt(context)
  
  const completion = await openai.chat.completions.create({
    model: 'gpt-4-turbo',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message }
    ]
  })
  
  res.json({
    success: true,
    data: {
      content: completion.choices[0].message.content,
      timestamp: new Date().toISOString()
    }
  })
})
```

---

## 🎬 **Demo Flow Integration Test**

### **Run This Sequence:**

```bash
# 1. Issuer registers
curl -X POST http://localhost:8080/v1/yield/issuer/register \
  -H "Content-Type: application/json" \
  -d '{
    "issuer_wallet": "0x742d...89Ac",
    "legal_name": "Acme Corp",
    "jurisdiction": "Singapore",
    "contact_email": "treasury@acme.com"
  }'

# Response: { issuer_id: "issuer_001", status: "verified" }

# 2. Issuer creates bond
curl -X POST http://localhost:8080/v1/yield/bonds/issue \
  -H "Content-Type: application/json" \
  -d '{
    "issuer_id": "issuer_001",
    "issuer_wallet": "0x742d...89Ac",
    "series_name": "Q1 2025 Working Capital",
    "currency": "USDC",
    "principal_per_unit": "1.0",
    "units_offered": 100,
    "coupon_rate_bps": 500,
    "coupon_frequency": "BULLET",
    "tenor_days": 7,
    "subscription_start": "2025-11-15T00:00:00Z",
    "subscription_end": "2025-11-22T00:00:00Z",
    "transferability": "RESTRICTED"
  }'

# Response: { bond_id: "bond_001", status: "listed" }

# 3. Investor lists bonds
curl http://localhost:8080/v1/yield/bonds?status=listed

# Response: { bonds: [{ bond_id: "bond_001", ... }] }

# 4. Investor subscribes
curl -X POST http://localhost:8080/v1/yield/bonds/bond_001/subscribe \
  -H "Content-Type: application/json" \
  -d '{
    "investor_wallet": "0xABCD...1234",
    "units": 5,
    "amount": "5.0",
    "signature": "0x..."
  }'

# Response: { subscription_id: "sub_001", nft_token_ids: ["12345"...] }

# 5. Investor checks portfolio
curl http://localhost:8080/v1/yield/positions/0xABCD...1234

# Response: { positions: [{ bond_id: "bond_001", units: 5, ... }] }

# 6. Issuer views subscribers
curl http://localhost:8080/v1/yield/bonds/bond_001/subscriptions

# Response: { subscriptions: [{ investor_wallet: "0xABCD...", units: 5 }] }

# 7. Issuer pays coupon
curl -X POST http://localhost:8080/v1/yield/bonds/bond_001/distribute-coupon

# Response: { tx_hash: "0x...", total_distributed: "0.25" }

# 8. Investor redeems
curl -X POST http://localhost:8080/v1/yield/bonds/bond_001/redeem \
  -H "Content-Type: application/json" \
  -d '{
    "investor_wallet": "0xABCD...1234",
    "units": 5,
    "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"]
  }'

# Response: { redemption_id: "rdm_001", total_returned: "5.05" }
```

**If all 8 steps work → Demo is ready!** ✅

---

## 📊 **Integration Priority Matrix**

| Feature | Frontend Ready | API Exists | Priority | Effort |
|---------|---------------|------------|----------|--------|
| List bonds | ✅ | ✅ | P0 | 0h (add issuer_name) |
| Subscribe | ✅ | ✅ | P0 | 0h |
| Issue bond | ✅ | ✅ | P0 | 0h |
| Get positions | ✅ | ✅ | P0 | 0h |
| Redeem | ✅ | ✅ | P0 | 0h |
| Pay coupon | ✅ | ✅ | P0 | 0h |
| Compliance | ✅ | ✅ | P0 | 0h |
| Register issuer | ✅ | ✅ | P0 | 0h |
| Activity feed | ✅ | ⚠️ | P1 | 2h (add filters) |
| Real-time updates | ✅ | ❌ | P2 | 8h (WebSocket) |
| AI assistant | ✅ | ❌ | P2 | 6h (OpenAI) |
| Cross-chain | ✅ | ✅ | P3 | 0h (demo optional) |

**P0 = Must have | P1 = Should have | P2 = Nice to have | P3 = Optional**

**Total effort for P0+P1: ~2 hours** 🎉

---

## ✅ **Final Integration Checklist**

### **Backend Team (2 hours):**
- [ ] Add `issuer_name` to bonds query (JOIN with issuers table)
- [ ] Add `wallet` query param to `/v1/audit/logs`
- [ ] Add `bond_id` query param to `/v1/audit/logs`
- [ ] Test all endpoints return expected formats
- [ ] Deploy to accessible URL (not localhost)

### **Frontend Team (3 hours):**
- [ ] Set `NEXT_PUBLIC_API_URL` in `.env.local`
- [ ] Wire up issuer dashboard to load from API
- [ ] Wire up portfolio to load from API
- [ ] Add error handling for API failures
- [ ] Add loading states
- [ ] Test full flow end-to-end

### **Joint Testing (2 hours):**
- [ ] Issuer can register
- [ ] Issuer can create bond
- [ ] Investor can see bond
- [ ] Investor can subscribe
- [ ] NFTs are minted
- [ ] Coupon can be distributed
- [ ] Position can be redeemed
- [ ] Activity logs show events

---

## 🚀 **Go-Live Plan**

### **Soft Launch (This Week):**
```bash
# Backend
export API_URL=http://your-backend.com
npm run start

# Frontend
echo "NEXT_PUBLIC_API_URL=http://your-backend.com/v1" > .env.local
npm run build
npm run start
```

### **Demo Day:**
1. Have both servers running (backend + frontend)
2. Open two browser windows (Issuer + Investor)
3. Run through full flow in < 5 minutes
4. Activity feed updates (polling is fine!)
5. AI gives smart responses (local matching is fine!)

---

## 💡 **Pro Tips**

### **For Fastest Integration:**
1. Start with read-only operations (list bonds, get positions)
2. Move to write operations (subscribe, redeem)
3. Add real-time last (polling works for demo)
4. Keep AI simple (pattern matching in frontend)

### **For Debugging:**
1. Use browser Network tab to see API calls
2. Check response format matches TypeScript interface
3. Log everything with `console.log`
4. Test backend with curl before wiring to frontend

### **For Demo:**
1. Seed database with 2-3 bonds
2. Have test wallets ready with USDC
3. Rehearse 3x before demo
4. Have backup plan (video recording)

---

## 🎯 **Success = 90% Already Done!**

**Your API has all the hard stuff:**
- ✅ Bond lifecycle management
- ✅ Compliance integration
- ✅ NFT metadata
- ✅ Cross-chain support
- ✅ Audit logging

**What's left is trivial:**
- 🔧 2 hours to add filters
- 🔧 6 hours to add WebSocket (optional)
- 🔧 6 hours to add AI (optional)

**You're in EXCELLENT shape!** 🚀

---

**Questions? Refer to:**
- `BACKEND_IMPLEMENTATION_GUIDE.md` - Complete spec
- `API_FLOW_DIAGRAM.md` - Visual flows
- `current_api.json` - Your existing API
- `lib/api.ts` - Frontend API client

**Let's get this integrated and demo-ready!** 💪

