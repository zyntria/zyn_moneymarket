# Zyn Platform - API Flow Diagrams

Visual guide to understanding the data flow for each user journey.

---

## 🎯 Flow 1: Issuer Registration & Bond Creation

```
┌─────────────┐
│   ISSUER    │
│  (Wallet)   │
└──────┬──────┘
       │
       │ 1. Connect Wallet
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/auth/connect          │
│  { wallet, signature }          │
└──────┬──────────────────────────┘
       │
       │ Returns: session_token
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/compliance/check      │
│  { wallet_address }             │
└──────┬──────────────────────────┘
       │
       │ ──────► Elliptic API
       │         (KYC/AML Check)
       │
       │ ◄────── Risk Score: 15
       │
       ▼
┌─────────────────────────────────┐
│  Response: "approved"           │
│  Frontend: Show registration    │
└──────┬──────────────────────────┘
       │
       │ 2. Fill Registration Form
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/yield/issuer/register │
│  {                              │
│    issuer_wallet,               │
│    legal_name,                  │
│    jurisdiction,                │
│    contact_email                │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ Database: INSERT INTO issuers
       │
       ▼
┌─────────────────────────────────┐
│  Returns: issuer_id             │
│  Status: "verified"             │
└──────┬──────────────────────────┘
       │
       │ 3. Create Bond Form
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/yield/bonds/issue     │
│  {                              │
│    issuer_id,                   │
│    series_name,                 │
│    currency: "USDC",            │
│    units_offered: 100,          │
│    coupon_rate_bps: 500,        │
│    tenor_days: 7                │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ ──────► Smart Contract
       │         BondVault.issueBond()
       │
       │ ◄────── bond_id, nft_contract
       │
       │ Database: INSERT INTO bonds
       │
       ▼
┌─────────────────────────────────┐
│  Returns: bond_id               │
│  Status: "listed"               │
│  Activity: "Bond Issued" event  │
└─────────────────────────────────┘
```

---

## 💰 Flow 2: Investor Subscription

```
┌─────────────┐
│  INVESTOR   │
│  (Wallet)   │
└──────┬──────┘
       │
       │ 1. Browse Marketplace
       │
       ▼
┌─────────────────────────────────┐
│  GET /v1/yield/bonds            │
│  ?status=listed                 │
└──────┬──────────────────────────┘
       │
       │ Database: SELECT * FROM bonds
       │           WHERE status = 'listed'
       │
       ▼
┌─────────────────────────────────┐
│  Returns: Array of bonds        │
│  Frontend: Display in cards     │
└──────┬──────────────────────────┘
       │
       │ 2. Select Bond + Enter Units
       │
       ▼
┌─────────────────────────────────┐
│  Frontend: Request Wallet Sign  │
│  User: Approve in MetaMask      │
└──────┬──────────────────────────┘
       │
       │ Signature obtained
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/yield/bonds/          │
│       {bond_id}/subscribe       │
│  {                              │
│    investor_wallet,             │
│    units: 5,                    │
│    amount: "5.0",               │
│    signature                    │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ 1. Validate subscription window
       │ 2. Check wallet USDC balance
       │ 3. Verify signature
       │
       ▼
┌─────────────────────────────────┐
│  Smart Contract Calls:          │
│                                 │
│  1. USDC.transferFrom()         │
│     (investor → BondVault)      │
│                                 │
│  2. BondNFT.mint()              │
│     (5 NFTs → investor)         │
└──────┬──────────────────────────┘
       │
       │ NFT Token IDs: [12345, 12346, 12347, 12348, 12349]
       │
       ▼
┌─────────────────────────────────┐
│  Database Updates:              │
│                                 │
│  1. INSERT INTO subscriptions   │
│  2. INSERT INTO positions       │
│  3. UPDATE bonds                │
│     SET units_subscribed += 5   │
│  4. INSERT INTO audit_logs      │
│     (subscription event)        │
└──────┬──────────────────────────┘
       │
       │ ──────► Activity Feed (WebSocket)
       │         Push to all connected clients
       │
       ▼
┌─────────────────────────────────┐
│  Returns to Frontend:           │
│  {                              │
│    subscription_id,             │
│    nft_token_ids: [12345...],   │
│    tx_hash,                     │
│    status: "confirmed"          │
│  }                              │
│                                 │
│  Frontend: Show success modal   │
│  Display NFT certificates       │
└─────────────────────────────────┘
```

---

## 💸 Flow 3: Coupon Distribution

```
┌─────────────┐
│   ISSUER    │
│ (Dashboard) │
└──────┬──────┘
       │
       │ 1. Open Bond Detail
       │
       ▼
┌─────────────────────────────────┐
│  GET /v1/yield/bonds/{bond_id}  │
│       /subscriptions            │
└──────┬──────────────────────────┘
       │
       │ Database: Get all subscribers
       │
       ▼
┌─────────────────────────────────┐
│  Returns: List of investors     │
│  - 0xABCD...: 5 units           │
│  - 0xDEF0...: 10 units          │
│  - 0x1234...: 3 units           │
│                                 │
│  Total: 18 units                │
│  Coupon/unit: 0.05 USDC         │
│  Total: 0.90 USDC               │
└──────┬──────────────────────────┘
       │
       │ 2. Click "Pay Coupon"
       │    Confirm Modal
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/yield/bonds/          │
│       {bond_id}/                │
│       distribute-coupon         │
│  {                              │
│    bond_id,                     │
│    issuer_wallet,               │
│    signature                    │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ 1. Verify issuer owns bond
       │ 2. Calculate coupon per investor
       │
       ▼
┌─────────────────────────────────┐
│  Smart Contract:                │
│  BondVault.distributeCoupon()   │
│                                 │
│  Transfers:                     │
│  - 0.25 USDC → 0xABCD... (5u)   │
│  - 0.50 USDC → 0xDEF0... (10u)  │
│  - 0.15 USDC → 0x1234... (3u)   │
└──────┬──────────────────────────┘
       │
       │ Database: INSERT INTO coupon_distributions
       │           INSERT INTO audit_logs (3 events)
       │
       │ ──────► Activity Feed
       │         Notify all investors
       │
       │ ──────► AI Assistant
       │         Update context for next query
       │
       ▼
┌─────────────────────────────────┐
│  Investors see:                 │
│  • Wallet balance increased     │
│  • Activity: "Coupon Received"  │
│  • AI: "You received 0.25 USDC" │
│                                 │
│  Issuer sees:                   │
│  • Activity: "Coupon Paid"      │
│  • KPI: Coupons Paid updated    │
└─────────────────────────────────┘
```

---

## 🔄 Flow 4: Bond Redemption

```
┌─────────────┐
│  INVESTOR   │
│ (Portfolio) │
└──────┬──────┘
       │
       │ 1. View Portfolio
       │
       ▼
┌─────────────────────────────────┐
│  GET /v1/yield/positions/       │
│      {wallet_address}           │
└──────┬──────────────────────────┘
       │
       │ Database: SELECT from positions
       │           WHERE investor = wallet
       │           AND status = 'active'
       │
       ▼
┌─────────────────────────────────┐
│  Returns: Active positions      │
│  {                              │
│    bond_id: "bond_001",         │
│    units: 5,                    │
│    principal: "5.0",            │
│    nft_token_ids: [12345...],   │
│    redeemable: true,            │
│    maturity_date: "2025-11-22"  │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ 2. Click "Redeem"
       │    Confirm Modal
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/yield/bonds/          │
│       {bond_id}/redeem          │
│  {                              │
│    investor_wallet,             │
│    units: 5,                    │
│    nft_token_ids: [12345...],   │
│    signature                    │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ 1. Verify NFT ownership
       │ 2. Check bond is matured
       │ 3. Calculate total return
       │
       ▼
┌─────────────────────────────────┐
│  Smart Contract Calls:          │
│                                 │
│  1. BondNFT.burn([12345...])    │
│     (Burn 5 NFTs)               │
│                                 │
│  2. BondVault.redeem()          │
│     Transfer 5.05 USDC          │
│     (5.0 principal + 0.05 coup) │
└──────┬──────────────────────────┘
       │
       │ Database:
       │ - INSERT INTO redemptions
       │ - UPDATE positions SET status = 'redeemed'
       │ - UPDATE bonds SET units_subscribed -= 5
       │ - INSERT INTO audit_logs
       │
       │ ──────► Activity Feed
       │         "Redemption Completed"
       │
       ▼
┌─────────────────────────────────┐
│  Returns:                       │
│  {                              │
│    redemption_id,               │
│    principal_returned: "5.0",   │
│    final_coupon: "0.05",        │
│    total_returned: "5.05",      │
│    nfts_burned: [12345...],     │
│    tx_hash                      │
│  }                              │
│                                 │
│  Frontend: Show success         │
│  Update portfolio               │
│  Remove position from list      │
└─────────────────────────────────┘
```

---

## 🤖 Flow 5: AI Assistant Interaction

```
┌─────────────┐
│  INVESTOR   │
│ (Viewing    │
│  Bond)      │
└──────┬──────┘
       │
       │ Types: "How much will I earn
       │         if I invest 5 USDC?"
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/chat/message          │
│  {                              │
│    session_id,                  │
│    wallet_address,              │
│    role: "investor",            │
│    message: "How much...",      │
│    context: {                   │
│      bond_id: "bond_001",       │
│      bond_details: {            │
│        coupon_rate_bps: 500,    │
│        tenor_days: 7,           │
│        principal: 1.0           │
│      },                         │
│      wallet_balance: "1000.0"   │
│    }                            │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ 1. Store user message in DB
       │ 2. Build AI prompt with context
       │
       ▼
┌─────────────────────────────────┐
│  AI Prompt Construction:        │
│                                 │
│  System: "You are Zyn AI..."    │
│                                 │
│  Context:                       │
│  - Role: investor               │
│  - Viewing: Q1 2025 WC bond     │
│  - APY: 5.0%, Tenor: 7 days     │
│  - Wallet: 1000 USDC            │
│                                 │
│  User: "How much will I earn    │
│         if I invest 5 USDC?"    │
└──────┬──────────────────────────┘
       │
       │ ──────► OpenAI API
       │         POST /v1/chat/completions
       │
       │ ◄────── AI Response
       │
       ▼
┌─────────────────────────────────┐
│  AI Response Processing:        │
│                                 │
│  "Based on 5 USDC investment:   │
│                                 │
│  • APY: 5.0%                    │
│  • Tenor: 7 days                │
│  • Coupon: ~0.0048 USDC         │
│  • Total return: 5.0048 USDC    │
│                                 │
│  Short-term, low-risk bond."    │
└──────┬──────────────────────────┘
       │
       │ Store in chat_messages
       │
       ▼
┌─────────────────────────────────┐
│  Returns to Frontend:           │
│  {                              │
│    message_id,                  │
│    role: "assistant",           │
│    content: "Based on...",      │
│    timestamp                    │
│  }                              │
│                                 │
│  Frontend: Display in chat UI   │
└─────────────────────────────────┘
```

---

## 📡 Flow 6: Real-time Activity Feed

```
┌──────────────┐    ┌──────────────┐
│  ISSUER      │    │  INVESTOR    │
│  Browser     │    │  Browser     │
└──────┬───────┘    └──────┬───────┘
       │                   │
       │ WebSocket Connect │
       │                   │
       ▼                   ▼
┌─────────────────────────────────┐
│  WS /v1/activity/ws             │
│  ?wallet={address}              │
│                                 │
│  Server: Store connection       │
│  Map: wallet → websocket        │
└─────────────────────────────────┘
       │                   │
       │                   │
       │ (Meanwhile...)    │
       │                   │
       │ Issuer pays coupon│
       │ via dashboard     │
       │                   │
       ▼                   │
┌─────────────────────────────────┐
│  Smart Contract Event:          │
│  CouponDistributed()            │
│                                 │
│  Event Listener detects         │
└──────┬──────────────────────────┘
       │
       │ Parse event data
       │
       ▼
┌─────────────────────────────────┐
│  Backend Processing:            │
│                                 │
│  1. Get all bond subscribers    │
│  2. Create activity events:     │
│     - For issuer: "Coupon Paid" │
│     - For each investor:        │
│       "Coupon Received"         │
│                                 │
│  3. INSERT INTO audit_logs      │
└──────┬──────────────────────────┘
       │
       │ Find active WebSocket connections
       │
       ▼                   ▼
┌──────────────┐    ┌──────────────┐
│  Push to     │    │  Push to     │
│  ISSUER      │    │  INVESTOR    │
│  WebSocket   │    │  WebSocket   │
│              │    │              │
│  Event:      │    │  Event:      │
│  "Coupon     │    │  "Coupon     │
│   Paid"      │    │   Received"  │
└──────┬───────┘    └──────┬───────┘
       │                   │
       │ Frontend updates  │ Frontend updates
       │ activity panel    │ activity panel
       │                   │ + wallet balance
       │                   │
       ▼                   ▼
  [Activity Feed]     [Activity Feed]
  [Updated in         [Updated in
   Real-time]          Real-time]
```

---

## 🌉 Flow 7: Cross-Chain Investment (CCTP)

```
┌─────────────┐
│  INVESTOR   │
│ (Ethereum)  │
└──────┬──────┘
       │
       │ 1. On Ethereum, wants to
       │    invest in ARC bond
       │
       ▼
┌─────────────────────────────────┐
│  POST /v1/yield/cross-chain/    │
│       invest                    │
│  {                              │
│    source_chain: "ETHEREUM",    │
│    source_wallet: "0x...",      │
│    destination_chain: "ARC",    │
│    bond_id: "bond_001",         │
│    amount: "5.0",               │
│    units: 5                     │
│  }                              │
└──────┬──────────────────────────┘
       │
       │ Create CCTP request
       │ INSERT INTO cross_chain_requests
       │
       ▼
┌─────────────────────────────────┐
│  STEP 1: Bridge USDC            │
│                                 │
│  Ethereum:                      │
│  TokenMessenger.depositForBurn()│
│  - Burn 5 USDC on Ethereum      │
│  - Emit MessageSent event       │
└──────┬──────────────────────────┘
       │
       │ Get message_hash from event
       │ Store: bridge_tx_hash
       │
       ▼
┌─────────────────────────────────┐
│  STEP 2: Poll Attestation       │
│                                 │
│  Loop every 5 seconds:          │
│  GET https://iris-api.circle    │
│      .com/attestations/         │
│      {message_hash}             │
│                                 │
│  Wait for: status = "complete"  │
└──────┬──────────────────────────┘
       │
       │ Attestation received
       │ Store: attestation_hash
       │
       ▼
┌─────────────────────────────────┐
│  STEP 3: Mint USDC on ARC       │
│                                 │
│  ARC:                           │
│  MessageTransmitter             │
│    .receiveMessage(             │
│      message,                   │
│      attestation                │
│    )                            │
│                                 │
│  Result: 5 USDC minted on ARC   │
└──────┬──────────────────────────┘
       │
       │ Update: subscription_tx_hash
       │
       ▼
┌─────────────────────────────────┐
│  STEP 4: Subscribe to Bond      │
│                                 │
│  ARC:                           │
│  1. BondVault.subscribe()       │
│  2. BondNFT.mint(5)             │
│                                 │
│  Result: NFTs issued to wallet  │
└──────┬──────────────────────────┘
       │
       │ Update: status = 'completed'
       │ Create subscription record
       │ Create activity events
       │
       ▼
┌─────────────────────────────────┐
│  Frontend Shows:                │
│                                 │
│  Progress indicator:            │
│  ✓ Bridging USDC (1/3)          │
│  ✓ Attestation received (2/3)   │
│  ✓ Bond subscribed (3/3)        │
│                                 │
│  Success: 5 NFTs minted         │
│                                 │
│  AI Explains:                   │
│  "You bridged 5 USDC from       │
│   Ethereum and subscribed to    │
│   Q1 2025 Working Capital.      │
│   NFTs #12345-12349 issued."    │
└─────────────────────────────────┘
```

---

## 📊 Flow 8: Dashboard Data Loading

```
┌─────────────┐
│   ISSUER    │
│ (Dashboard) │
└──────┬──────┘
       │
       │ Page loads
       │
       ├────────────────────────────┐
       │                            │
       ▼                            ▼
┌──────────────┐         ┌──────────────┐
│ GET /v1/     │         │ GET /v1/     │
│ yield/bonds  │         │ yield/stats  │
│ ?issuer_id   │         │ ?issuer_id   │
└──────┬───────┘         └──────┬───────┘
       │                        │
       │ Parallel fetches       │
       │                        │
       ▼                        ▼
   [Bond List]              [KPIs]
   - Bond 1                 - Total: $20,500
   - Bond 2                 - Active: 2
   - Bond 3                 - Investors: 247
                            - Coupons: $12,450
       │                        │
       └───────┬────────────────┘
               │
               │ Data merged
               │
               ▼
      ┌─────────────────┐
      │  Dashboard UI   │
      │  fully rendered │
      └─────────────────┘
```

---

## 🔗 Data Relationships

```
┌─────────────┐
│   ISSUER    │
│             │
│  issuer_id  │
└──────┬──────┘
       │
       │ one-to-many
       │
       ▼
┌─────────────┐
│    BOND     │
│             │
│   bond_id   │◄─────────────┐
└──────┬──────┘              │
       │                     │
       │ one-to-many         │
       │                     │
       ▼                     │
┌─────────────┐              │
│SUBSCRIPTION │              │
│             │              │
│ sub_id      │              │
│ investor    │              │
│ bond_id     │──────────────┘
│ nft_ids[]   │
└──────┬──────┘
       │
       │ one-to-one
       │
       ▼
┌─────────────┐
│  POSITION   │
│             │
│ position_id │
│ investor    │
│ bond_id     │
│ units_held  │
│ nft_ids[]   │
└─────────────┘


COUPON_DISTRIBUTIONS
  └─► bond_id
  └─► Multiple investors

REDEMPTIONS
  └─► bond_id
  └─► investor
  └─► nft_ids[] (burned)

AUDIT_LOGS
  └─► target_entity_id
      (can be bond_id, subscription_id, etc.)
```

---

## ⚡ Quick Reference: Critical Paths

### Path 1: Issue Bond
```
Register Issuer → Pass Compliance → Create Bond → Deploy Contract → List on Marketplace
```

### Path 2: Invest in Bond
```
Connect Wallet → Browse Marketplace → Select Bond → Sign TX → Transfer USDC → Mint NFT → Update Portfolio
```

### Path 3: Earn Yield
```
Hold Position → Issuer Pays Coupon → Smart Contract Distributes → Wallet Balance Increases → Activity Feed Updates
```

### Path 4: Exit Position
```
Navigate to Portfolio → Select Position → Redeem → Burn NFT → Receive Principal + Coupon → Activity Feed Updates
```

---

**Use these diagrams to understand the full system flow before coding!**

