# Zyn Bond Marketplace - Complete Backend Implementation Guide

**For Backend Developers**

This document provides a comprehensive guide to implement all backend services needed to bring the Zyn platform to life.

---

## 🎯 Platform Overview

Zyn is an institutional-grade bond marketplace on ARC Network enabling:
- **Issuers**: Create and manage tokenized debt instruments with automated compliance
- **Investors**: Discover, subscribe to, and redeem bonds with NFT certificates
- **Multi-chain**: Support for 8+ blockchains via Circle CCTP

---

## 📋 Table of Contents

1. [Wallet Integration](#1-wallet-integration)
2. [API Endpoints](#2-api-endpoints)
3. [Database Schemas](#3-database-schemas)
4. [Smart Contract Integration](#4-smart-contract-integration)
5. [AI/Chat System](#5-aichat-system)
6. [Activity Feed & Real-time Updates](#6-activity-feed--real-time-updates)
7. [Compliance Integration](#7-compliance-integration)
8. [NFT Metadata & Media](#8-nft-metadata--media)
9. [Cross-Chain Integration](#9-cross-chain-integration)
10. [Testing & Demo Data](#10-testing--demo-data)

---

## 1. Wallet Integration

### 1.1 Frontend Wallet Connection (Already Implemented)

The frontend uses `wagmi` for wallet connection. Backend needs to:

**Tasks:**
- [ ] Validate wallet signatures for authentication
- [ ] Store wallet addresses in database (lowercase, checksummed)
- [ ] Track wallet roles (issuer vs investor)
- [ ] Handle wallet disconnection/session cleanup

**API Endpoints Needed:**
```
POST /v1/auth/connect
POST /v1/auth/disconnect
GET  /v1/auth/session
```

**Request/Response:**
```typescript
// POST /v1/auth/connect
{
  wallet_address: string
  signature: string
  message: string
  chain_id: number
}
→ { session_token: string, role: 'issuer' | 'investor', expires_at: string }

// GET /v1/auth/session
Headers: { Authorization: "Bearer {session_token}" }
→ { wallet_address: string, role: string, is_valid: boolean }
```

---

## 2. API Endpoints

### 2.1 Health & Status

```
GET  /v1/health
GET  /v1/ping
```

### 2.2 Issuer Endpoints

#### A. Issuer Registration
```
POST /v1/yield/issuer/register
GET  /v1/yield/issuer/{wallet_address}
```

**Request (POST):**
```json
{
  "issuer_wallet": "0x...",
  "legal_name": "Acme Corporation",
  "jurisdiction": "Singapore",
  "registration_number": "SG-12345",
  "contact_email": "treasury@acme.com",
  "website": "https://acme.com",
  "kyc_hash": "ipfs://..."
}
```

**Response:**
```json
{
  "issuer_id": "issuer_abc123",
  "issuer_wallet": "0x...",
  "legal_name": "Acme Corporation",
  "status": "verified",
  "registered_at": "2025-11-15T10:00:00Z"
}
```

#### B. Bond Issuance
```
POST /v1/yield/bonds/issue
GET  /v1/yield/bonds?issuer_id={id}
GET  /v1/yield/bonds/{bond_id}
```

**Request (POST /v1/yield/bonds/issue):**
```json
{
  "issuer_id": "issuer_abc123",
  "issuer_wallet": "0x...",
  "currency": "USDC",
  "series_name": "Q1 2025 Working Capital",
  "principal_per_unit": "1.0",
  "units_offered": 100,
  "coupon_rate_bps": 500,
  "coupon_frequency": "BULLET",
  "tenor_days": 7,
  "subscription_start": "2025-11-15T00:00:00Z",
  "subscription_end": "2025-11-22T00:00:00Z",
  "transferability": "RESTRICTED",
  "disclosure_uri": "ipfs://..."
}
```

**Response:**
```json
{
  "bond_id": "bond_xyz789",
  "issuer_id": "issuer_abc123",
  "series_name": "Q1 2025 Working Capital",
  "status": "listed",
  "nft_contract": "0x...",
  "issue_date": "2025-11-15T10:00:00Z",
  "maturity_date": "2025-11-22T00:00:00Z"
}
```

#### C. Subscribers & Coupon Distribution
```
GET  /v1/yield/bonds/{bond_id}/subscriptions
POST /v1/yield/bonds/{bond_id}/distribute-coupon
```

**GET /v1/yield/bonds/{bond_id}/subscriptions Response:**
```json
{
  "bond_id": "bond_xyz789",
  "subscriptions": [
    {
      "investor_wallet": "0xABCD...",
      "units": 5,
      "amount": "5.0",
      "nft_token_id": "12345",
      "subscribed_at": "2025-11-15T12:00:00Z",
      "tx_hash": "0x..."
    }
  ],
  "total_subscribed": 25,
  "total_investors": 8
}
```

**POST /v1/yield/bonds/{bond_id}/distribute-coupon Request:**
```json
{
  "bond_id": "bond_xyz789",
  "issuer_wallet": "0x...",
  "signature": "0x..."
}
```

**Response:**
```json
{
  "tx_hash": "0x...",
  "total_distributed": "12.5",
  "recipients": 8,
  "coupon_per_unit": "0.05",
  "distributed_at": "2025-11-20T10:00:00Z"
}
```

#### D. Platform Stats (for Issuer Dashboard)
```
GET /v1/yield/stats?issuer_id={id}
```

**Response:**
```json
{
  "total_raised": "20500.00",
  "active_bonds": 2,
  "total_investors": 247,
  "coupons_paid": "12450.00",
  "avg_subscription_rate": 0.68
}
```

---

### 2.3 Investor Endpoints

#### A. Bond Listing & Discovery
```
GET /v1/yield/bonds?status=listed
GET /v1/yield/bonds?status=listed&currency=USDC
GET /v1/yield/bonds?status=listed&tenor_min=7&tenor_max=30
```

**Response:**
```json
{
  "bonds": [
    {
      "bond_id": "bond_xyz789",
      "series_name": "Q1 2025 Working Capital",
      "issuer_name": "Acme Corp",
      "issuer_id": "issuer_abc123",
      "currency": "USDC",
      "units_offered": 100,
      "units_subscribed": 25,
      "principal_per_unit": "1.0",
      "coupon_rate_bps": 500,
      "tenor_days": 7,
      "status": "listed",
      "subscription_start": "2025-11-15T00:00:00Z",
      "subscription_end": "2025-11-22T00:00:00Z",
      "maturity_date": "2025-11-22T00:00:00Z"
    }
  ],
  "total": 5,
  "page": 1,
  "limit": 50
}
```

#### B. Bond Subscription
```
POST /v1/yield/bonds/{bond_id}/subscribe
```

**Request:**
```json
{
  "bond_id": "bond_xyz789",
  "investor_wallet": "0x...",
  "units": 5,
  "amount": "5.0",
  "signature": "0x...",
  "tx_hash": "0x..." // Optional: if frontend handles contract call
}
```

**Response:**
```json
{
  "subscription_id": "sub_123",
  "bond_id": "bond_xyz789",
  "investor_wallet": "0x...",
  "units": 5,
  "amount": "5.0",
  "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],
  "tx_hash": "0x...",
  "subscribed_at": "2025-11-15T12:00:00Z",
  "status": "confirmed"
}
```

#### C. Portfolio & Positions
```
GET /v1/yield/positions/{wallet_address}
GET /v1/yield/positions/{wallet_address}/history
```

**GET /v1/yield/positions/{wallet_address} Response:**
```json
{
  "positions": [
    {
      "bond_id": "bond_xyz789",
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
  "total_principal": "750.0",
  "total_positions": 2
}
```

**GET /v1/yield/positions/{wallet_address}/history Response:**
```json
{
  "history": [
    {
      "id": "evt_123",
      "type": "subscription",
      "bond_id": "bond_xyz789",
      "bond_name": "Q1 2025 Working Capital",
      "amount": "5.0",
      "currency": "USDC",
      "tx_hash": "0x...",
      "timestamp": "2025-11-15T12:00:00Z"
    },
    {
      "id": "evt_124",
      "type": "coupon",
      "bond_id": "bond_xyz789",
      "bond_name": "Q1 2025 Working Capital",
      "amount": "0.25",
      "currency": "USDC",
      "tx_hash": "0x...",
      "timestamp": "2025-11-20T10:00:00Z"
    }
  ]
}
```

#### D. Redemption
```
POST /v1/yield/bonds/{bond_id}/redeem
```

**Request:**
```json
{
  "bond_id": "bond_xyz789",
  "investor_wallet": "0x...",
  "units": 5,
  "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],
  "signature": "0x..."
}
```

**Response:**
```json
{
  "redemption_id": "rdm_456",
  "bond_id": "bond_xyz789",
  "investor_wallet": "0x...",
  "principal_returned": "5.0",
  "final_coupon": "0.05",
  "total_returned": "5.05",
  "nfts_burned": ["12345", "12346", "12347", "12348", "12349"],
  "tx_hash": "0x...",
  "redeemed_at": "2025-11-22T10:00:00Z"
}
```

---

### 2.4 Compliance Endpoints

```
POST /v1/compliance/check
POST /v1/compliance/check-batch
```

**POST /v1/compliance/check Request:**
```json
{
  "wallet_address": "0x..."
}
```

**Response:**
```json
{
  "wallet": "0x...",
  "status": "approved",
  "risk_score": 15,
  "checks": {
    "sanctions": false,
    "high_risk": false,
    "fraud": false
  },
  "message": "Wallet cleared for transactions",
  "timestamp": "2025-11-15T10:00:00Z",
  "provider": "Elliptic"
}
```

**Possible statuses:**
- `approved` - Green light for transactions
- `flagged` - Requires manual review
- `rejected` - Cannot transact

---

### 2.5 Activity & Audit Endpoints

```
GET /v1/audit/logs?wallet={address}
GET /v1/audit/logs?bond_id={id}
GET /v1/audit/stats
```

**GET /v1/audit/logs Response:**
```json
{
  "events": [
    {
      "id": "evt_123",
      "type": "bond_issued",
      "title": "Bond Issued",
      "description": "Q1 2025 Working Capital - 100 units @ 5% APY",
      "actor": "0x742d...89Ac",
      "bond_id": "bond_xyz789",
      "amount": "100.0",
      "currency": "USDC",
      "timestamp": "2025-11-15T10:00:00Z",
      "tx_hash": "0x...",
      "status": "completed"
    },
    {
      "id": "evt_124",
      "type": "subscription",
      "title": "New Subscription",
      "description": "5 units by 0xABCD... (NFT #12345-12349)",
      "actor": "0xABCD...1234",
      "bond_id": "bond_xyz789",
      "amount": "5.0",
      "currency": "USDC",
      "timestamp": "2025-11-15T12:00:00Z",
      "tx_hash": "0x...",
      "status": "completed"
    }
  ],
  "total": 156,
  "page": 1
}
```

**Event Types:**
- `bond_issued` - New bond created
- `subscription` - Investor subscribed to bond
- `coupon_paid` - Coupon distributed
- `redemption` - Bond redeemed
- `cross_chain` - Cross-chain bridge + invest/redeem

---

### 2.6 NFT & Media Endpoints

```
GET /v1/nft/bonds/{bond_id}/metadata.json
GET /v1/nft/tokens/{token_id}/metadata.json
GET /v1/nft/bonds/{bond_id}/image
GET /v1/media/nft-image/{token_id}
```

**GET /v1/nft/bonds/{bond_id}/metadata.json Response:**
```json
{
  "name": "Zyn Bond Certificate - Q1 2025 Working Capital",
  "description": "Institutional bond issued by Acme Corp on ARC Network",
  "image": "https://api.zyn.finance/v1/nft/bonds/bond_xyz789/image",
  "external_url": "https://app.zyn.finance/bonds/bond_xyz789",
  "attributes": [
    { "trait_type": "Issuer", "value": "Acme Corp" },
    { "trait_type": "Currency", "value": "USDC" },
    { "trait_type": "Principal per Unit", "value": "1.0" },
    { "trait_type": "APY", "value": "5.0%" },
    { "trait_type": "Tenor", "value": "7 days" },
    { "trait_type": "Maturity Date", "value": "2025-11-22" },
    { "trait_type": "Status", "value": "Active" }
  ]
}
```

---

### 2.7 Cross-Chain Endpoints (Optional for v1)

```
POST /v1/yield/cross-chain/invest
POST /v1/yield/cross-chain/redeem
GET  /v1/yield/multi-chain/balances/{wallet}
GET  /v1/cctp/attestation/{message_hash}
```

**POST /v1/yield/cross-chain/invest Request:**
```json
{
  "source_chain": "ETHEREUM",
  "source_wallet": "0x...",
  "destination_chain": "ARC",
  "bond_id": "bond_xyz789",
  "amount": "5.0",
  "currency": "USDC",
  "units": 5,
  "signature": "0x..."
}
```

**Response:**
```json
{
  "request_id": "cctp_req_123",
  "bridge_tx_hash": "0x...",
  "subscription_tx_hash": "0x...",
  "status": "pending",
  "estimated_completion": "2025-11-15T12:05:00Z",
  "steps": [
    { "step": "bridge", "status": "confirming", "tx_hash": "0x..." },
    { "step": "subscribe", "status": "pending", "tx_hash": null },
    { "step": "mint_nft", "status": "pending", "tx_hash": null }
  ]
}
```

---

## 3. Database Schemas

### 3.1 Core Tables

#### `issuers`
```sql
CREATE TABLE issuers (
  issuer_id VARCHAR(64) PRIMARY KEY,
  wallet_address VARCHAR(42) UNIQUE NOT NULL,
  legal_name VARCHAR(255) NOT NULL,
  jurisdiction VARCHAR(100),
  registration_number VARCHAR(100),
  contact_email VARCHAR(255),
  website VARCHAR(255),
  kyc_hash VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending', -- pending, verified, suspended
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_issuers_wallet ON issuers(wallet_address);
CREATE INDEX idx_issuers_status ON issuers(status);
```

#### `bonds`
```sql
CREATE TABLE bonds (
  bond_id VARCHAR(64) PRIMARY KEY,
  issuer_id VARCHAR(64) REFERENCES issuers(issuer_id),
  issuer_wallet VARCHAR(42) NOT NULL,
  series_name VARCHAR(255) NOT NULL,
  currency VARCHAR(10) NOT NULL, -- USDC, EURC, etc.
  principal_per_unit DECIMAL(20, 6) NOT NULL,
  units_offered INTEGER NOT NULL,
  units_subscribed INTEGER DEFAULT 0,
  coupon_rate_bps INTEGER NOT NULL,
  coupon_frequency VARCHAR(20) NOT NULL, -- MONTHLY, QUARTERLY, BULLET
  tenor_days INTEGER NOT NULL,
  subscription_start TIMESTAMP NOT NULL,
  subscription_end TIMESTAMP NOT NULL,
  issue_date TIMESTAMP,
  maturity_date TIMESTAMP,
  nft_contract VARCHAR(42),
  transferability VARCHAR(20) DEFAULT 'RESTRICTED',
  disclosure_uri TEXT,
  status VARCHAR(20) DEFAULT 'draft', -- draft, listed, closed, active, matured, defaulted
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_bonds_issuer ON bonds(issuer_id);
CREATE INDEX idx_bonds_status ON bonds(status);
CREATE INDEX idx_bonds_currency ON bonds(currency);
CREATE INDEX idx_bonds_maturity ON bonds(maturity_date);
```

#### `subscriptions`
```sql
CREATE TABLE subscriptions (
  subscription_id VARCHAR(64) PRIMARY KEY,
  bond_id VARCHAR(64) REFERENCES bonds(bond_id),
  investor_wallet VARCHAR(42) NOT NULL,
  units INTEGER NOT NULL,
  amount DECIMAL(20, 6) NOT NULL,
  nft_token_ids TEXT[], -- Array of token IDs
  tx_hash VARCHAR(66) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending', -- pending, confirmed, failed
  subscribed_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_bond ON subscriptions(bond_id);
CREATE INDEX idx_subscriptions_investor ON subscriptions(investor_wallet);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
```

#### `positions`
```sql
CREATE TABLE positions (
  position_id VARCHAR(64) PRIMARY KEY,
  subscription_id VARCHAR(64) REFERENCES subscriptions(subscription_id),
  bond_id VARCHAR(64) REFERENCES bonds(bond_id),
  investor_wallet VARCHAR(42) NOT NULL,
  units_held INTEGER NOT NULL,
  units_redeemed INTEGER DEFAULT 0,
  principal DECIMAL(20, 6) NOT NULL,
  currency VARCHAR(10) NOT NULL,
  nft_token_ids TEXT[],
  status VARCHAR(20) DEFAULT 'active', -- active, redeemed, transferred
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_positions_investor ON positions(investor_wallet);
CREATE INDEX idx_positions_bond ON positions(bond_id);
CREATE INDEX idx_positions_status ON positions(status);
```

#### `coupon_distributions`
```sql
CREATE TABLE coupon_distributions (
  distribution_id VARCHAR(64) PRIMARY KEY,
  bond_id VARCHAR(64) REFERENCES bonds(bond_id),
  period_number INTEGER NOT NULL,
  coupon_per_unit DECIMAL(20, 6) NOT NULL,
  total_distributed DECIMAL(20, 6) NOT NULL,
  recipients INTEGER NOT NULL,
  tx_hash VARCHAR(66) NOT NULL,
  distributed_at TIMESTAMP DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'completed'
);

CREATE INDEX idx_distributions_bond ON coupon_distributions(bond_id);
```

#### `redemptions`
```sql
CREATE TABLE redemptions (
  redemption_id VARCHAR(64) PRIMARY KEY,
  bond_id VARCHAR(64) REFERENCES bonds(bond_id),
  investor_wallet VARCHAR(42) NOT NULL,
  units INTEGER NOT NULL,
  principal_returned DECIMAL(20, 6) NOT NULL,
  final_coupon DECIMAL(20, 6) DEFAULT 0,
  total_returned DECIMAL(20, 6) NOT NULL,
  nft_token_ids TEXT[],
  tx_hash VARCHAR(66) NOT NULL,
  redeemed_at TIMESTAMP DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'completed'
);

CREATE INDEX idx_redemptions_bond ON redemptions(bond_id);
CREATE INDEX idx_redemptions_investor ON redemptions(investor_wallet);
```

#### `compliance_checks`
```sql
CREATE TABLE compliance_checks (
  check_id VARCHAR(64) PRIMARY KEY,
  wallet_address VARCHAR(42) NOT NULL,
  status VARCHAR(20) NOT NULL, -- approved, flagged, rejected
  risk_score INTEGER,
  sanctions_hit BOOLEAN DEFAULT false,
  high_risk_hit BOOLEAN DEFAULT false,
  fraud_hit BOOLEAN DEFAULT false,
  provider VARCHAR(50) DEFAULT 'Elliptic',
  message TEXT,
  checked_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_compliance_wallet ON compliance_checks(wallet_address);
CREATE INDEX idx_compliance_status ON compliance_checks(status);
```

#### `audit_logs`
```sql
CREATE TABLE audit_logs (
  log_id VARCHAR(64) PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  actor_wallet VARCHAR(42),
  target_entity_type VARCHAR(50), -- bond, subscription, position
  target_entity_id VARCHAR(64),
  event_data JSONB,
  tx_hash VARCHAR(66),
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_actor ON audit_logs(actor_wallet);
CREATE INDEX idx_audit_entity ON audit_logs(target_entity_id);
CREATE INDEX idx_audit_type ON audit_logs(event_type);
CREATE INDEX idx_audit_time ON audit_logs(timestamp DESC);
```

---

### 3.2 Additional Tables for Advanced Features

#### `nft_metadata`
```sql
CREATE TABLE nft_metadata (
  token_id VARCHAR(64) PRIMARY KEY,
  bond_id VARCHAR(64) REFERENCES bonds(bond_id),
  owner_wallet VARCHAR(42) NOT NULL,
  metadata_uri TEXT,
  image_uri TEXT,
  attributes JSONB,
  minted_at TIMESTAMP DEFAULT NOW(),
  burned_at TIMESTAMP
);

CREATE INDEX idx_nft_owner ON nft_metadata(owner_wallet);
CREATE INDEX idx_nft_bond ON nft_metadata(bond_id);
```

#### `chat_sessions` (for AI Assistant)
```sql
CREATE TABLE chat_sessions (
  session_id VARCHAR(64) PRIMARY KEY,
  wallet_address VARCHAR(42) NOT NULL,
  role VARCHAR(20) NOT NULL, -- investor, issuer
  context JSONB, -- Current bonds, positions, etc.
  created_at TIMESTAMP DEFAULT NOW(),
  last_active TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_chat_wallet ON chat_sessions(wallet_address);
```

#### `chat_messages`
```sql
CREATE TABLE chat_messages (
  message_id VARCHAR(64) PRIMARY KEY,
  session_id VARCHAR(64) REFERENCES chat_sessions(session_id),
  role VARCHAR(20) NOT NULL, -- user, assistant
  content TEXT NOT NULL,
  context_snapshot JSONB, -- Bonds visible, wallet state at time of message
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_messages_session ON chat_messages(session_id);
CREATE INDEX idx_messages_time ON chat_messages(timestamp DESC);
```

#### `cross_chain_requests`
```sql
CREATE TABLE cross_chain_requests (
  request_id VARCHAR(64) PRIMARY KEY,
  request_type VARCHAR(20) NOT NULL, -- invest, redeem
  source_chain VARCHAR(20) NOT NULL,
  destination_chain VARCHAR(20) NOT NULL,
  wallet_address VARCHAR(42) NOT NULL,
  bond_id VARCHAR(64),
  amount DECIMAL(20, 6),
  currency VARCHAR(10),
  bridge_tx_hash VARCHAR(66),
  subscription_tx_hash VARCHAR(66),
  attestation_hash VARCHAR(66),
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

CREATE INDEX idx_cctp_wallet ON cross_chain_requests(wallet_address);
CREATE INDEX idx_cctp_status ON cross_chain_requests(status);
```

---

## 4. Smart Contract Integration

### 4.1 Required Contracts

#### A. **BondVault Contract**
Manages bond lifecycle and USDC/EURC escrow

**Key Functions:**
```solidity
function issueBond(
  string memory seriesName,
  uint256 unitsOffered,
  uint256 principalPerUnit,
  uint256 couponRateBps,
  uint256 tenorDays,
  address currency
) external returns (bytes32 bondId)

function subscribe(
  bytes32 bondId,
  uint256 units,
  bytes memory signature
) external payable

function distributeCoupon(
  bytes32 bondId
) external

function redeem(
  bytes32 bondId,
  uint256[] calldata tokenIds
) external
```

#### B. **BondNFT Contract (ERC-721)**
Issues NFT certificates for bond units

**Key Functions:**
```solidity
function mint(
  address to,
  bytes32 bondId,
  uint256 units
) external returns (uint256[] memory tokenIds)

function burn(
  uint256[] calldata tokenIds
) external

function getBondInfo(
  uint256 tokenId
) external view returns (bytes32 bondId, address owner)
```

#### C. **ComplianceRegistry Contract**
On-chain compliance whitelist

**Key Functions:**
```solidity
function checkCompliance(
  address wallet
) external view returns (bool approved)

function updateCompliance(
  address wallet,
  bool approved
) external onlyAdmin
```

---

### 4.2 Contract Events to Monitor

Backend should listen to these events and update database:

```solidity
// BondVault Events
event BondIssued(bytes32 indexed bondId, address indexed issuer, uint256 unitsOffered)
event Subscribed(bytes32 indexed bondId, address indexed investor, uint256 units, uint256[] tokenIds)
event CouponDistributed(bytes32 indexed bondId, uint256 totalAmount, uint256 recipients)
event Redeemed(bytes32 indexed bondId, address indexed investor, uint256 units, uint256 amount)

// BondNFT Events
event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)
event BondNFTMinted(uint256 indexed tokenId, bytes32 bondId, address owner)
event BondNFTBurned(uint256 indexed tokenId, bytes32 bondId)
```

**Implementation:**
- Use ethers.js or web3.js to listen to contract events
- Update database in real-time
- Push events to activity feed via WebSocket/SSE

---

## 5. AI/Chat System

### 5.1 Context-Aware AI Assistant

**Requirements:**
- OpenAI GPT-4 or Claude API integration
- Context injection from user's current view
- Role-specific prompts (issuer vs investor)

### 5.2 Chat API Endpoints

```
POST /v1/chat/message
GET  /v1/chat/sessions/{wallet_address}
GET  /v1/chat/sessions/{session_id}/messages
DELETE /v1/chat/sessions/{session_id}
```

**POST /v1/chat/message Request:**
```json
{
  "session_id": "sess_123",
  "wallet_address": "0x...",
  "role": "investor",
  "message": "How much will I earn if I invest 5 USDC in this bond?",
  "context": {
    "current_page": "bond_detail",
    "bond_id": "bond_xyz789",
    "bond_details": {
      "series_name": "Q1 2025 Working Capital",
      "coupon_rate_bps": 500,
      "tenor_days": 7,
      "principal_per_unit": "1.0"
    },
    "wallet_balance": "1000.0",
    "positions": []
  }
}
```

**Response:**
```json
{
  "message_id": "msg_456",
  "session_id": "sess_123",
  "role": "assistant",
  "content": "Based on a 5 USDC investment in Q1 2025 Working Capital:\n\n• APY: 5.0%\n• Tenor: 7 days\n• Expected coupon: ~0.0048 USDC\n• Total return at maturity: 5.0048 USDC\n\nThis is a short-term, low-risk bond perfect for stable returns.",
  "timestamp": "2025-11-15T12:00:00Z"
}
```

### 5.3 AI Prompt Engineering

**System Prompt Template:**

```
You are Zyn AI, an institutional bond market assistant.

User Role: {investor|issuer}
Current Context: {page, bonds visible, positions held}
Recent Activity: {last 5 events}

Guidelines:
- Use precise financial terminology
- Always show calculations when discussing returns
- Reference specific bond IDs and amounts
- Be concise but thorough
- Use bullet points for clarity
- Format numbers with proper decimals

Example questions you should handle:
Investor: "How much will I earn?", "Is this risky?", "What just happened?"
Issuer: "What's my coupon obligation?", "Who are my investors?", "Explain this bond"
```

**Context Injection Strategy:**
1. Always include current wallet balance
2. Include visible bonds on screen
3. Include user's positions if investor
4. Include recent activity (last 20 min)
5. Include selected bond details if on bond detail page

---

## 6. Activity Feed & Real-time Updates

### 6.1 Real-time Architecture

**Option 1: Server-Sent Events (SSE)**
```
GET /v1/activity/stream?wallet={address}
```

**Option 2: WebSocket**
```
WS /v1/activity/ws?wallet={address}
```

**Option 3: Polling**
```
GET /v1/activity/recent?wallet={address}&since={timestamp}
```

### 6.2 Activity Feed Events

**Event Structure:**
```typescript
interface ActivityEvent {
  id: string
  type: 'bond_issued' | 'subscription' | 'coupon_paid' | 'redemption' | 'cross_chain'
  title: string
  description: string
  actor: string // wallet address
  bond_id?: string
  amount?: string
  currency?: string
  nft_ids?: string[]
  tx_hash?: string
  timestamp: string
  status: 'completed' | 'pending' | 'failed'
}
```

### 6.3 Event Triggers

**When to create activity events:**

1. **Bond Issued** - When issuer creates new bond
   ```json
   {
     "type": "bond_issued",
     "title": "Bond Issued",
     "description": "Q1 2025 Working Capital - 100 units @ 5% APY",
     "actor": "0x742d...89Ac",
     "bond_id": "bond_xyz789"
   }
   ```

2. **New Subscription** - When investor subscribes
   ```json
   {
     "type": "subscription",
     "title": "New Subscription",
     "description": "5 units by 0xABCD... (NFT #12345-12349)",
     "actor": "0xABCD...1234",
     "bond_id": "bond_xyz789",
     "amount": "5.0",
     "currency": "USDC",
     "nft_ids": ["12345", "12346", "12347", "12348", "12349"]
   }
   ```

3. **Coupon Paid** - When issuer distributes coupon
   ```json
   {
     "type": "coupon_paid",
     "title": "Coupon Distributed",
     "description": "0.05 USDC per unit to 8 holders",
     "actor": "0x742d...89Ac",
     "bond_id": "bond_xyz789",
     "amount": "1.25",
     "currency": "USDC"
   }
   ```

4. **Redemption** - When investor redeems
   ```json
   {
     "type": "redemption",
     "title": "Bond Redeemed",
     "description": "5.05 USDC returned to 0xABCD...",
     "actor": "0xABCD...1234",
     "bond_id": "bond_xyz789",
     "amount": "5.05",
     "currency": "USDC"
   }
   ```

### 6.4 Filter Requirements

Activity feed needs to filter by:
- `all` - All platform events
- `my_activity` - Events where actor = current wallet
- `this_bond` - Events related to specific bond_id

**API:**
```
GET /v1/audit/logs?filter=all
GET /v1/audit/logs?filter=my_activity&wallet={address}
GET /v1/audit/logs?filter=bond&bond_id={id}
```

---

## 7. Compliance Integration

### 7.1 Elliptic API Integration

**Provider:** Elliptic Holistic Screening API

**Implementation Steps:**

1. **API Key Setup**
   - Get Elliptic API key from environment variable
   - Store in `ELLIPTIC_API_KEY`

2. **Compliance Check Flow**
```typescript
async function checkCompliance(walletAddress: string) {
  // 1. Call Elliptic API
  const response = await fetch('https://api.elliptic.co/v2/wallet/synchronous', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${ELLIPTIC_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      subject: {
        asset: 'ETH',
        hash: walletAddress,
        type: 'address'
      },
      type: 'wallet_exposure'
    })
  })

  // 2. Parse risk score
  const result = await response.json()
  const riskScore = result.risk_score || 0
  
  // 3. Determine status
  let status = 'approved'
  if (riskScore > 70) status = 'rejected'
  else if (riskScore > 30) status = 'flagged'
  
  // 4. Store in database
  await db.compliance_checks.insert({
    wallet_address: walletAddress,
    status,
    risk_score: riskScore,
    sanctions_hit: result.sanctions || false,
    high_risk_hit: riskScore > 50,
    fraud_hit: result.fraud || false,
    provider: 'Elliptic',
    message: getComplianceMessage(status),
    checked_at: new Date()
  })
  
  return { status, risk_score: riskScore }
}
```

3. **Caching Strategy**
   - Cache results for 24 hours
   - Re-check on major transactions (> $10k)
   - Batch check for issuer registration

### 7.2 Compliance Endpoints

**Backend must implement:**
```
POST /v1/compliance/check
POST /v1/compliance/check-batch
GET  /v1/compliance/status/{wallet_address}
```

---

## 8. NFT Metadata & Media

### 8.1 Dynamic NFT Image Generation

**Requirements:**
- Generate unique bond certificate images
- Include bond details (issuer, amount, APY, maturity)
- Support different currencies and tenors

**Tech Stack Options:**
- **Option 1**: SVG generation (lightweight, dynamic)
- **Option 2**: Canvas API (Node.js)
- **Option 3**: Cloudinary/IMGIX (third-party)

**Recommended: SVG Template**

```svg
<svg width="400" height="600" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0EA5E9" />
      <stop offset="100%" style="stop-color:#8B5CF6" />
    </linearGradient>
  </defs>
  
  <!-- Background -->
  <rect width="400" height="600" fill="url(#grad)" opacity="0.1"/>
  <rect width="400" height="600" fill="#0A0F1E" opacity="0.95"/>
  
  <!-- Border -->
  <rect x="10" y="10" width="380" height="580" fill="none" stroke="url(#grad)" stroke-width="2"/>
  
  <!-- Logo -->
  <text x="200" y="60" text-anchor="middle" fill="#0EA5E9" font-size="32" font-weight="bold">Zyn</text>
  <text x="200" y="85" text-anchor="middle" fill="#6B7280" font-size="12">Bond Certificate</text>
  
  <!-- Bond Name -->
  <text x="200" y="140" text-anchor="middle" fill="#F9FAFB" font-size="20" font-weight="bold">{{BOND_NAME}}</text>
  <text x="200" y="165" text-anchor="middle" fill="#9CA3AF" font-size="14">{{SERIES_NAME}}</text>
  
  <!-- Issuer -->
  <text x="40" y="220" fill="#9CA3AF" font-size="12">Issuer</text>
  <text x="40" y="245" fill="#F9FAFB" font-size="16" font-weight="600">{{ISSUER_NAME}}</text>
  
  <!-- Principal -->
  <text x="40" y="300" fill="#9CA3AF" font-size="12">Principal</text>
  <text x="40" y="325" fill="#0EA5E9" font-size="24" font-weight="bold">{{PRINCIPAL}} {{CURRENCY}}</text>
  
  <!-- APY -->
  <text x="240" y="300" fill="#9CA3AF" font-size="12">APY</text>
  <text x="240" y="325" fill="#10B981" font-size="24" font-weight="bold">{{APY}}%</text>
  
  <!-- Maturity -->
  <text x="40" y="380" fill="#9CA3AF" font-size="12">Maturity Date</text>
  <text x="40" y="405" fill="#F9FAFB" font-size="16">{{MATURITY_DATE}}</text>
  
  <!-- NFT ID -->
  <text x="200" y="480" text-anchor="middle" fill="#6B7280" font-size="10">NFT Token ID</text>
  <text x="200" y="505" text-anchor="middle" fill="#8B5CF6" font-size="14" font-family="monospace">{{TOKEN_ID}}</text>
  
  <!-- Footer -->
  <text x="200" y="560" text-anchor="middle" fill="#4B5563" font-size="10">Issued on ARC Network • Compliant & Auditable</text>
</svg>
```

**API Implementation:**
```typescript
app.get('/v1/nft/bonds/:bondId/image', async (req, res) => {
  const bond = await db.bonds.findOne({ bond_id: req.params.bondId })
  const svg = generateBondCertificate(bond)
  res.setHeader('Content-Type', 'image/svg+xml')
  res.send(svg)
})
```

---

## 9. Cross-Chain Integration (Circle CCTP)

### 9.1 Architecture Overview

**Flow for Cross-Chain Invest:**
1. User on Ethereum wants to invest in ARC bond
2. Frontend calls `/v1/yield/cross-chain/invest`
3. Backend:
   - Initiates CCTP bridge (USDC burn on Ethereum)
   - Monitors attestation service
   - Once attested, mint USDC on ARC
   - Execute bond subscription on ARC
   - Mint NFT certificate

### 9.2 CCTP Integration Steps

**Required Services:**
- Circle CCTP Relayer
- Attestation monitoring
- Multi-chain RPC nodes (Ethereum, Base, Arbitrum, Polygon, ARC)

**Key Endpoints:**
```
POST /v1/cctp/bridge
GET  /v1/cctp/attestation/{message_hash}
POST /v1/yield/cross-chain/invest
POST /v1/yield/cross-chain/redeem
```

**Implementation:**
```typescript
// Bridge USDC from Ethereum to ARC
async function bridgeUSDC(
  sourceChain: string,
  destinationChain: string,
  amount: string,
  recipient: string
) {
  // 1. Call CCTP TokenMessenger contract on source chain
  const burnTx = await tokenMessenger.depositForBurn(
    amount,
    CHAIN_IDS[destinationChain],
    recipient,
    USDC_ADDRESS
  )
  
  // 2. Wait for confirmation
  await burnTx.wait()
  
  // 3. Get message hash from event
  const messageHash = getMessageHashFromLogs(burnTx)
  
  // 4. Poll Circle attestation service
  const attestation = await pollAttestation(messageHash)
  
  // 5. Mint on destination chain
  const mintTx = await messageTransmitter.receiveMessage(
    attestation.message,
    attestation.signature
  )
  
  return { burnTx: burnTx.hash, mintTx: mintTx.hash }
}
```

---

## 10. Testing & Demo Data

### 10.1 Seed Data for Demo

**Create these fixtures for demo:**

**Issuers:**
```sql
INSERT INTO issuers VALUES
  ('issuer_001', '0x742d...89Ac', 'Acme Corporation', 'Singapore', 'verified'),
  ('issuer_002', '0x9876...5432', 'TechCorp Inc.', 'USA', 'verified'),
  ('issuer_003', '0x3456...7890', 'FinanceDAO', 'Cayman Islands', 'verified');
```

**Bonds:**
```sql
INSERT INTO bonds VALUES
  ('bond_001', 'issuer_001', 'Q1 2025 Working Capital', 'USDC', 1.0, 100, 25, 500, 'BULLET', 7, 'listed'),
  ('bond_002', 'issuer_002', 'Expansion Series A', 'USDC', 1.0, 200, 90, 450, 'BULLET', 180, 'listed'),
  ('bond_003', 'issuer_003', 'Infrastructure Bond 2025', 'EURC', 1.0, 500, 175, 550, 'QUARTERLY', 365, 'listed');
```

**Subscriptions (for demo investor wallet):**
```sql
INSERT INTO subscriptions VALUES
  ('sub_001', 'bond_001', '0xABCD...1234', 5, 5.0, ['12345','12346','12347','12348','12349'], '0x...', 'confirmed');
```

### 10.2 Mock Endpoints for Development

Create mock versions that return realistic data:
```
GET /v1/mock/bonds
GET /v1/mock/positions/{wallet}
GET /v1/mock/activity
```

---

## 11. Environment Variables

```bash
# API Configuration
NEXT_PUBLIC_API_URL=https://api.zyn.finance/v1
API_SECRET_KEY=your_secret_key

# Database
DATABASE_URL=postgresql://user:pass@host:5432/zyn_bonds
DATABASE_POOL_SIZE=20

# Blockchain RPC Nodes
ARC_RPC_URL=https://rpc.arc.network
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
BASE_RPC_URL=https://base-mainnet.g.alchemy.com/v2/YOUR_KEY

# Smart Contracts (ARC Network)
BOND_VAULT_ADDRESS=0x...
BOND_NFT_ADDRESS=0x...
COMPLIANCE_REGISTRY_ADDRESS=0x...
USDC_ADDRESS=0x...

# CCTP Contracts
CCTP_TOKEN_MESSENGER=0x...
CCTP_MESSAGE_TRANSMITTER=0x...

# Compliance
ELLIPTIC_API_KEY=your_elliptic_key
ELLIPTIC_API_URL=https://api.elliptic.co/v2

# AI Assistant
OPENAI_API_KEY=sk-...
AI_MODEL=gpt-4-turbo

# Circle CCTP
CIRCLE_API_KEY=your_circle_key
CIRCLE_ATTESTATION_URL=https://iris-api.circle.com

# Redis (for caching & real-time)
REDIS_URL=redis://localhost:6379

# Session
SESSION_SECRET=your_session_secret
JWT_SECRET=your_jwt_secret
```

---

## 12. Implementation Priority & Task Assignment

### **Phase 1: Core Infrastructure (Week 1)**
**Dev A - Smart Contracts & Blockchain:**
- [ ] Deploy BondVault contract on ARC Testnet
- [ ] Deploy BondNFT (ERC-721) contract
- [ ] Deploy ComplianceRegistry contract
- [ ] Set up event listeners for all contract events
- [ ] Create scripts for contract interaction

**Dev B - API & Database:**
- [ ] Set up PostgreSQL database
- [ ] Create all table schemas
- [ ] Implement issuer registration endpoints
- [ ] Implement bond issuance endpoints
- [ ] Implement bond listing endpoints
- [ ] Set up basic authentication

---

### **Phase 2: Bond Lifecycle (Week 2)**
**Dev A - On-Chain Operations:**
- [ ] Implement subscription flow (USDC escrow + NFT mint)
- [ ] Implement coupon distribution logic
- [ ] Implement redemption flow (NFT burn + USDC return)
- [ ] Test full lifecycle end-to-end

**Dev B - API Endpoints:**
- [ ] POST /v1/yield/bonds/{bond_id}/subscribe
- [ ] GET /v1/yield/positions/{wallet}
- [ ] POST /v1/yield/bonds/{bond_id}/distribute-coupon
- [ ] POST /v1/yield/bonds/{bond_id}/redeem
- [ ] GET /v1/yield/bonds/{bond_id}/subscriptions

---

### **Phase 3: Compliance & Security (Week 3)**
**Dev A:**
- [ ] Integrate Elliptic API for wallet screening
- [ ] Implement compliance caching (24hr TTL)
- [ ] Add compliance checks to subscription flow
- [ ] Create compliance dashboard for admins

**Dev B:**
- [ ] Implement wallet signature verification
- [ ] Add JWT-based authentication
- [ ] Rate limiting on all endpoints
- [ ] Input validation & sanitization
- [ ] Error handling & logging

---

### **Phase 4: Advanced Features (Week 4)**
**Dev A - Cross-Chain:**
- [ ] Set up Circle CCTP integration
- [ ] Implement cross-chain invest endpoint
- [ ] Implement cross-chain redeem endpoint
- [ ] Monitor attestation service
- [ ] Multi-chain balance aggregation

**Dev B - Real-time & AI:**
- [ ] Set up WebSocket server for activity feed
- [ ] Implement AI chat endpoints with OpenAI
- [ ] Context injection for AI responses
- [ ] NFT image generation service
- [ ] NFT metadata endpoints

---

## 13. API Response Standards

### 13.1 Success Response Format
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2025-11-15T12:00:00Z"
}
```

### 13.2 Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Wallet has insufficient USDC balance",
    "details": {
      "required": "5.0",
      "available": "3.5"
    }
  },
  "timestamp": "2025-11-15T12:00:00Z"
}
```

### 13.3 Common Error Codes
```
AUTH_INVALID - Invalid authentication
WALLET_NOT_COMPLIANT - Wallet failed KYC/AML
BOND_NOT_FOUND - Bond ID doesn't exist
BOND_FULLY_SUBSCRIBED - No units available
INSUFFICIENT_BALANCE - Not enough USDC/EURC
SUBSCRIPTION_CLOSED - Outside subscription window
REDEMPTION_TOO_EARLY - Bond not yet matured
NFT_NOT_OWNED - Trying to redeem NFT you don't own
SIGNATURE_INVALID - Wallet signature verification failed
RATE_LIMIT_EXCEEDED - Too many requests
```

---

## 14. Security Best Practices

### 14.1 Authentication
- [ ] Require wallet signature for all write operations
- [ ] Implement message signing standard (EIP-712)
- [ ] Use JWT tokens with short expiry (1 hour)
- [ ] Refresh token mechanism

### 14.2 Authorization
- [ ] Issuer can only manage their own bonds
- [ ] Investor can only redeem their own NFTs
- [ ] Admin endpoints require special API key

### 14.3 Input Validation
- [ ] Validate all wallet addresses (checksum)
- [ ] Sanitize all string inputs
- [ ] Validate numeric ranges (units > 0, APY 0-100%, etc.)
- [ ] Check bond subscription windows
- [ ] Verify USDC allowances before transactions

### 14.4 Rate Limiting
```
/v1/compliance/check - 10 req/min per IP
/v1/yield/bonds/issue - 5 req/hour per wallet
/v1/yield/bonds/*/subscribe - 20 req/min per wallet
/v1/chat/message - 30 req/min per session
```

---

## 15. Monitoring & Observability

### 15.1 Logging

**Log these events:**
- All API requests with response times
- All blockchain transactions (submitted, confirmed, failed)
- All compliance checks
- All errors with stack traces
- All cross-chain requests

**Log Format (JSON):**
```json
{
  "timestamp": "2025-11-15T12:00:00Z",
  "level": "info",
  "service": "bond-api",
  "event": "bond_subscription",
  "wallet": "0xABCD...1234",
  "bond_id": "bond_xyz789",
  "units": 5,
  "tx_hash": "0x...",
  "duration_ms": 234
}
```

### 15.2 Metrics to Track

**Business Metrics:**
- Total bonds issued
- Total capital raised (by currency)
- Total subscriptions
- Average subscription rate
- Total coupons distributed
- Active investors count
- Active issuers count

**Technical Metrics:**
- API response times (p50, p95, p99)
- Database query times
- Contract call success rate
- CCTP bridge success rate
- Compliance check times
- Error rates by endpoint

### 15.3 Alerts

**Set up alerts for:**
- API downtime > 1 minute
- Failed transactions > 5 in 10 minutes
- Database connection errors
- Contract call failures
- CCTP bridge stuck > 5 minutes
- Compliance API errors

---

## 16. Frontend Integration Points

### 16.1 What Frontend Expects

**All API responses should match these TypeScript interfaces:**

```typescript
// From lib/api.ts
interface Bond {
  bond_id: string
  series_name: string
  issuer_name?: string
  currency: string
  units_offered: number
  units_subscribed: number
  principal_per_unit?: string
  coupon_rate_bps?: number
  tenor_days?: number
  subscription_start?: string
  subscription_end?: string
  maturity_date?: string
  status: string
}

interface ApiResponse<T> {
  data?: T
  error?: string
  success: boolean
}
```

### 16.2 Frontend API Client Functions

Frontend already has these helper functions - backend must match signatures:

```typescript
// Issuer
registerIssuer(data: IssuerRegistration): Promise<ApiResponse<IssuerResponse>>
issueBond(data: BondIssuance): Promise<ApiResponse<Bond>>
listBonds(params?: ListBondsParams): Promise<ApiResponse<{ bonds: Bond[] }>>

// Investor
subscribeToBond(bondId: string, data: SubscriptionRequest): Promise<ApiResponse<SubscriptionResponse>>
getInvestorPositions(wallet: string): Promise<ApiResponse<{ positions: Position[] }>>
redeemBond(bondId: string, data: RedemptionRequest): Promise<ApiResponse<RedemptionResponse>>

// Compliance
checkWalletCompliance(wallet: string): Promise<ComplianceResult>

// Platform
getPlatformStats(): Promise<ApiResponse<PlatformStats>>
```

---

## 17. Demo Flow Testing Checklist

**For Demo Day - This MUST work end-to-end:**

### Person A (Issuer):
- [ ] Connect wallet (0x742d...89Ac)
- [ ] Pass compliance check
- [ ] Register as issuer "Acme Corp"
- [ ] Create bond: Q1 2025 WC, 100 units, 1 USDC, 5%, 7 days
- [ ] See bond appear in "My Bonds"
- [ ] See bond go live in marketplace (real-time)

### Person B (Investor):
- [ ] Connect different wallet (0xABCD...1234)
- [ ] Open Marketplace
- [ ] See Acme bond appear (real-time)
- [ ] Subscribe to 5 units
- [ ] Wallet signs transaction
- [ ] USDC leaves wallet
- [ ] NFT certificate minted (#12345-12349)
- [ ] Both see new subscription in activity feed

### Person A (Issuer - continued):
- [ ] Open "Subscribers" tab
- [ ] See investor row (wallet, 5 units, NFT IDs, timestamp)
- [ ] Click "Pay Coupon" (on bond detail)
- [ ] Confirm modal
- [ ] Coupon distributed (0.25 USDC total)
- [ ] Both see coupon event in activity feed

### Person B (Investor - continued):
- [ ] See wallet balance increase (+0.05 USDC)
- [ ] AI explains: "You received 0.05 USDC coupon"
- [ ] Open "My Portfolio"
- [ ] Click "Redeem" on position
- [ ] Confirm redemption
- [ ] NFT burns
- [ ] Principal returns (5.05 USDC)
- [ ] Both see redemption in activity feed

### (Optional) Cross-Chain Flow:
- [ ] Investor on Ethereum
- [ ] Click "Invest from Ethereum"
- [ ] CCTP bridge initiated
- [ ] Attestation received
- [ ] Subscription executed on ARC
- [ ] NFT minted
- [ ] AI explains full flow

---

## 18. Quick Start Commands for Backend Devs

### Database Setup
```bash
# Create database
createdb zyn_bonds

# Run migrations
npm run db:migrate

# Seed demo data
npm run db:seed
```

### Start Backend Services
```bash
# API Server
npm run start:api

# Event Listener (blockchain events)
npm run start:listener

# CCTP Relayer (optional)
npm run start:relayer
```

### Test Endpoints
```bash
# Health check
curl http://localhost:4000/v1/health

# List bonds
curl http://localhost:4000/v1/yield/bonds?status=listed

# Register issuer
curl -X POST http://localhost:4000/v1/yield/issuer/register \
  -H "Content-Type: application/json" \
  -d '{"issuer_wallet":"0x...","legal_name":"Test Corp",...}'
```

---

## 19. File Structure Recommendation

```
backend/
├── src/
│   ├── api/
│   │   ├── routes/
│   │   │   ├── issuer.ts
│   │   │   ├── bonds.ts
│   │   │   ├── investor.ts
│   │   │   ├── compliance.ts
│   │   │   ├── nft.ts
│   │   │   └── chat.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   ├── validation.ts
│   │   │   └── rate-limit.ts
│   │   └── server.ts
│   ├── blockchain/
│   │   ├── contracts/
│   │   │   ├── BondVault.sol
│   │   │   ├── BondNFT.sol
│   │   │   └── ComplianceRegistry.sol
│   │   ├── event-listener.ts
│   │   └── transaction-manager.ts
│   ├── services/
│   │   ├── compliance-service.ts
│   │   ├── nft-service.ts
│   │   ├── cctp-service.ts
│   │   ├── ai-service.ts
│   │   └── notification-service.ts
│   ├── db/
│   │   ├── migrations/
│   │   ├── models/
│   │   └── seed.ts
│   └── utils/
│       ├── logger.ts
│       ├── crypto.ts
│       └── validators.ts
├── tests/
├── .env.example
├── package.json
└── README.md
```

---

## 20. Critical Success Factors

### Must-Haves for Demo:
1. ✅ **Wallet connection** working on ARC Testnet
2. ✅ **Issuer registration** with auto-approve for demo
3. ✅ **Bond issuance** creates on-chain bond + NFT contract
4. ✅ **Subscription** transfers USDC + mints NFT
5. ✅ **Coupon distribution** pays all holders
6. ✅ **Redemption** burns NFT + returns principal
7. ✅ **Activity feed** updates in real-time
8. ✅ **AI assistant** gives smart contextual responses

### Nice-to-Haves:
- Cross-chain invest/redeem via CCTP
- Advanced analytics charts
- Email notifications
- Subscriber export (CSV)
- Multi-language support

---

## 21. API Testing with Frontend

### Test Each Endpoint:

```bash
# 1. Issuer Registration
curl -X POST localhost:4000/v1/yield/issuer/register \
  -d '{"issuer_wallet":"0x742d...89Ac","legal_name":"Acme Corp",...}'

# 2. Bond Issuance
curl -X POST localhost:4000/v1/yield/bonds/issue \
  -d '{"issuer_id":"issuer_001","series_name":"Test Bond",...}'

# 3. List Bonds
curl localhost:4000/v1/yield/bonds?status=listed

# 4. Subscribe
curl -X POST localhost:4000/v1/yield/bonds/bond_001/subscribe \
  -d '{"investor_wallet":"0xABCD...","units":5,...}'

# 5. Get Positions
curl localhost:4000/v1/yield/positions/0xABCD...1234

# 6. Distribute Coupon
curl -X POST localhost:4000/v1/yield/bonds/bond_001/distribute-coupon

# 7. Redeem
curl -X POST localhost:4000/v1/yield/bonds/bond_001/redeem \
  -d '{"investor_wallet":"0xABCD...","units":5,...}'
```

---

## 22. Questions for Backend Team

Before starting implementation, clarify:

1. **Database:** PostgreSQL or MongoDB?
2. **Backend Framework:** Node.js (Express/Fastify) or Python (FastAPI)?
3. **Smart Contract Language:** Solidity or Rust (if ARC supports)?
4. **Event Processing:** Redis queues or direct DB writes?
5. **AI Provider:** OpenAI, Anthropic Claude, or self-hosted?
6. **Real-time:** WebSocket, SSE, or polling?
7. **Hosting:** AWS, GCP, Railway, or self-hosted?
8. **CCTP:** Use Circle relayer or build custom?

---

## 23. Timeline Estimate

**Minimum Viable Demo:**
- Week 1-2: Core bond lifecycle (issue, subscribe, redeem)
- Week 3: Compliance + real-time activity
- Week 4: AI assistant + polish

**Full Production:**
- Month 1-2: Core features + security
- Month 3: Cross-chain + advanced analytics
- Month 4: Scale testing + audit

---

## 24. Support & Resources

**Documentation:**
- Circle CCTP Docs: https://developers.circle.com/stablecoins/cctp
- Elliptic API Docs: https://www.elliptic.co/developers
- ARC Network Docs: [provide link]
- ERC-721 Standard: https://eips.ethereum.org/EIPS/eip-721

**Frontend Repository:**
- Location: `/new_design`
- Already implemented: Wallet connection, UI components, API client
- Needs wiring: Real API calls to replace mock data

---

## 25. Contact & Coordination

**Daily Standups:**
- Sync on API contract changes
- Report blockers
- Demo progress

**Shared Resources:**
- API Base URL: TBD
- Testnet Faucet: TBD
- Contract Addresses: TBD
- Postman Collection: TBD

---

**This guide should give your backend team everything they need to build a world-class bond marketplace!** 🚀

**Questions? Create issues in the repo or ping in Slack/Discord.**

