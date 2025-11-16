# API Sample Requests & Responses

**For Backend Team - Exact request/response formats needed**

---

## 🎯 Critical Endpoints - Sample Data

### 1. Register Issuer

**Endpoint:** `POST /v1/yield/issuer/register`

**Sample Request:**
```json
{
  "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
  "legal_name": "Acme Corporation",
  "jurisdiction": "Singapore",
  "contact_email": "treasury@acme.com",
  "registration_number": "SG-201512345",
  "website": "https://acme.com"
}
```

**Sample Response:**
```json
{
  "issuer_id": "issuer_1731686400123",
  "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
  "legal_name": "Acme Corporation",
  "jurisdiction": "Singapore",
  "status": "verified",
  "registered_at": "2025-11-15T10:00:00.123Z"
}
```

---

### 2. Issue Bond

**Endpoint:** `POST /v1/yield/bonds/issue`

**Sample Request:**
```json
{
  "issuer_id": "issuer_1731686400123",
  "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
  "series_name": "Q1 2025 Working Capital",
  "currency": "USDC",
  "principal_per_unit": "1.0",
  "units_offered": 100,
  "coupon_rate_bps": 500,
  "coupon_frequency": "BULLET",
  "tenor_days": 7,
  "subscription_start": "2025-11-15T00:00:00Z",
  "subscription_end": "2025-11-22T00:00:00Z",
  "transferability": "RESTRICTED",
  "disclosure_uri": "ipfs://QmExample123..."
}
```

**Sample Response:**
```json
{
  "bond_id": "bond_1731686500456",
  "issuer_id": "issuer_1731686400123",
  "series_name": "Q1 2025 Working Capital",
  "currency": "USDC",
  "units_offered": 100,
  "units_subscribed": 0,
  "principal_per_unit": "1.0",
  "coupon_rate_bps": 500,
  "tenor_days": 7,
  "status": "listed",
  "nft_contract": "0x1234567890abcdef1234567890abcdef12345678",
  "issue_date": "2025-11-15T10:01:40.456Z",
  "maturity_date": "2025-11-22T00:00:00Z",
  "subscription_start": "2025-11-15T00:00:00Z",
  "subscription_end": "2025-11-22T00:00:00Z"
}
```

---

### 3. List Bonds

**Endpoint:** `GET /v1/yield/bonds?status=listed&limit=50`

**Sample Response:**
```json
{
  "bonds": [
    {
      "bond_id": "bond_1731686500456",
      "series_name": "Q1 2025 Working Capital",
      "issuer_id": "issuer_1731686400123",
      "issuer_name": "Acme Corporation",
      "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
      "currency": "USDC",
      "units_offered": 100,
      "units_subscribed": 25,
      "principal_per_unit": "1.0",
      "coupon_rate_bps": 500,
      "tenor_days": 7,
      "status": "listed",
      "subscription_start": "2025-11-15T00:00:00Z",
      "subscription_end": "2025-11-22T00:00:00Z",
      "maturity_date": "2025-11-22T00:00:00Z",
      "created_at": "2025-11-15T10:01:40.456Z"
    },
    {
      "bond_id": "bond_1731686600789",
      "series_name": "Expansion Series A",
      "issuer_id": "issuer_1731686500234",
      "issuer_name": "TechCorp Inc.",
      "issuer_wallet": "0x9876543210abcdef9876543210abcdef98765432",
      "currency": "USDC",
      "units_offered": 200,
      "units_subscribed": 90,
      "principal_per_unit": "1.0",
      "coupon_rate_bps": 450,
      "tenor_days": 180,
      "status": "listed",
      "subscription_start": "2025-11-10T00:00:00Z",
      "subscription_end": "2025-12-10T00:00:00Z",
      "maturity_date": "2026-05-09T00:00:00Z",
      "created_at": "2025-11-10T14:22:15.789Z"
    }
  ],
  "total": 2,
  "page": 1,
  "limit": 50
}
```

**CRITICAL:** Must include `issuer_name` field! (JOIN with issuers table)

---

### 4. Subscribe to Bond

**Endpoint:** `POST /v1/yield/bonds/{bond_id}/subscribe`

**Sample Request:**
```json
{
  "bond_id": "bond_1731686500456",
  "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
  "units": 5,
  "amount": "5.0",
  "signature": "0x1234567890abcdef...",
  "tx_hash": "0xabcd1234..." 
}
```

**Sample Response:**
```json
{
  "subscription_id": "sub_1731687000123",
  "bond_id": "bond_1731686500456",
  "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
  "units": 5,
  "amount": "5.0",
  "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],
  "tx_hash": "0xabcd1234567890abcdef1234567890abcdef1234567890abcdef1234567890ab",
  "subscribed_at": "2025-11-15T11:30:00.123Z",
  "status": "confirmed"
}
```

**CRITICAL:** Return array of `nft_token_ids` - one per unit!

---

### 5. Get Investor Positions

**Endpoint:** `GET /v1/yield/positions/{wallet_address}`

**Sample Response:**
```json
{
  "positions": [
    {
      "position_id": "pos_123",
      "bond_id": "bond_1731686500456",
      "series_name": "Q1 2025 Working Capital",
      "issuer_name": "Acme Corporation",
      "units": 5,
      "principal": "5.0",
      "currency": "USDC",
      "coupon_rate_bps": 500,
      "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],
      "status": "active",
      "invested_date": "2025-11-15T11:30:00Z",
      "maturity_date": "2025-11-22T00:00:00Z",
      "accrued_coupons": "0.0",
      "redeemable": false
    }
  ],
  "total_principal": "5.0",
  "total_positions": 1
}
```

---

### 6. Get Bond Subscribers (Issuer View)

**Endpoint:** `GET /v1/yield/bonds/{bond_id}/subscriptions`

**Sample Response:**
```json
{
  "bond_id": "bond_1731686500456",
  "subscriptions": [
    {
      "subscription_id": "sub_1731687000123",
      "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
      "units": 5,
      "amount": "5.0",
      "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],
      "tx_hash": "0xabcd...",
      "subscribed_at": "2025-11-15T11:30:00Z",
      "status": "confirmed"
    },
    {
      "subscription_id": "sub_1731687100456",
      "investor_wallet": "0x1234567890ABCDEF1234567890ABCDEF12345678",
      "units": 10,
      "amount": "10.0",
      "nft_token_ids": ["12350", "12351", "12352", "12353", "12354", "12355", "12356", "12357", "12358", "12359"],
      "tx_hash": "0xef12...",
      "subscribed_at": "2025-11-15T12:00:00Z",
      "status": "confirmed"
    }
  ],
  "total_subscribed": 15,
  "total_investors": 2,
  "total_amount": "15.0"
}
```

---

### 7. Distribute Coupon

**Endpoint:** `POST /v1/yield/bonds/{bond_id}/distribute-coupon`

**Sample Request:**
```json
{
  "bond_id": "bond_1731686500456",
  "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
  "signature": "0x..."
}
```

**Sample Response:**
```json
{
  "distribution_id": "dist_1731690000123",
  "bond_id": "bond_1731686500456",
  "period_number": 1,
  "coupon_per_unit": "0.05",
  "total_distributed": "0.75",
  "recipients": 2,
  "distributions": [
    {
      "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
      "units": 5,
      "amount": "0.25"
    },
    {
      "investor_wallet": "0x1234567890ABCDEF1234567890ABCDEF12345678",
      "units": 10,
      "amount": "0.50"
    }
  ],
  "tx_hash": "0x...",
  "distributed_at": "2025-11-20T10:00:00Z",
  "status": "completed"
}
```

---

### 8. Redeem Bond

**Endpoint:** `POST /v1/yield/bonds/{bond_id}/redeem`

**Sample Request:**
```json
{
  "bond_id": "bond_1731686500456",
  "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
  "units": 5,
  "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"],
  "signature": "0x..."
}
```

**Sample Response:**
```json
{
  "redemption_id": "rdm_1731780000123",
  "bond_id": "bond_1731686500456",
  "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
  "units": 5,
  "principal_returned": "5.0",
  "final_coupon": "0.05",
  "total_returned": "5.05",
  "nfts_burned": ["12345", "12346", "12347", "12348", "12349"],
  "tx_hash": "0x...",
  "redeemed_at": "2025-11-22T10:30:00Z",
  "status": "completed"
}
```

---

### 9. Get Activity Feed

**Endpoint:** `GET /v1/audit/logs?wallet={address}&limit=20`

**Sample Response:**
```json
{
  "logs": [
    {
      "log_id": "evt_1731690000123",
      "event_type": "coupon_paid",
      "actor_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
      "target_entity_id": "bond_1731686500456",
      "event_data": {
        "title": "Coupon Distributed",
        "description": "0.05 USDC per unit to 2 holders",
        "bond_name": "Q1 2025 Working Capital",
        "amount": "0.75",
        "currency": "USDC",
        "recipients": 2
      },
      "tx_hash": "0x...",
      "timestamp": "2025-11-20T10:00:00Z"
    },
    {
      "log_id": "evt_1731687100456",
      "event_type": "subscription",
      "actor_wallet": "0x1234567890ABCDEF1234567890ABCDEF12345678",
      "target_entity_id": "bond_1731686500456",
      "event_data": {
        "title": "New Subscription",
        "description": "10 units by 0x1234...5678 (NFT #12350-12359)",
        "bond_name": "Q1 2025 Working Capital",
        "amount": "10.0",
        "currency": "USDC",
        "units": 10,
        "nft_ids": ["12350", "12351", "12352", "12353", "12354", "12355", "12356", "12357", "12358", "12359"]
      },
      "tx_hash": "0x...",
      "timestamp": "2025-11-15T12:00:00Z"
    },
    {
      "log_id": "evt_1731687000123",
      "event_type": "subscription",
      "actor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
      "target_entity_id": "bond_1731686500456",
      "event_data": {
        "title": "New Subscription",
        "description": "5 units by 0xABCD...EF12 (NFT #12345-12349)",
        "bond_name": "Q1 2025 Working Capital",
        "amount": "5.0",
        "currency": "USDC",
        "units": 5,
        "nft_ids": ["12345", "12346", "12347", "12348", "12349"]
      },
      "tx_hash": "0x...",
      "timestamp": "2025-11-15T11:30:00Z"
    },
    {
      "log_id": "evt_1731686500456",
      "event_type": "bond_issued",
      "actor_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
      "target_entity_id": "bond_1731686500456",
      "event_data": {
        "title": "Bond Issued",
        "description": "Q1 2025 Working Capital - 100 units @ 5% APY",
        "bond_name": "Q1 2025 Working Capital",
        "units": 100,
        "apy": "5.0%",
        "currency": "USDC"
      },
      "tx_hash": "0x...",
      "timestamp": "2025-11-15T10:01:40Z"
    }
  ],
  "total": 4,
  "page": 1,
  "limit": 20
}
```

**CRITICAL:** 
- `event_data` must include `title` and `description`
- Support `?wallet={address}` filter
- Support `?bond_id={id}` filter

---

### 10. NFT Metadata

**Endpoint:** `GET /v1/nft/tokens/{token_id}/metadata.json`

**Sample Response:**
```json
{
  "name": "Zyn Bond Certificate #12345",
  "description": "Bond certificate for Q1 2025 Working Capital issued by Acme Corporation on ARC Network",
  "image": "https://api.zyn.finance/v1/nft/bonds/bond_1731686500456/image?token_id=12345",
  "external_url": "https://app.zyn.finance/bonds/bond_1731686500456",
  "attributes": [
    {
      "trait_type": "Issuer",
      "value": "Acme Corporation"
    },
    {
      "trait_type": "Bond Series",
      "value": "Q1 2025 Working Capital"
    },
    {
      "trait_type": "Currency",
      "value": "USDC"
    },
    {
      "trait_type": "Principal",
      "value": "1.0"
    },
    {
      "trait_type": "APY",
      "value": "5.0%"
    },
    {
      "trait_type": "Tenor",
      "value": "7 days"
    },
    {
      "trait_type": "Maturity Date",
      "value": "2025-11-22"
    },
    {
      "trait_type": "Status",
      "value": "Active"
    },
    {
      "trait_type": "Token ID",
      "value": "12345"
    }
  ]
}
```

---

## 🔧 **SQL Queries You Need**

### List Bonds with Issuer Name
```sql
SELECT 
  b.bond_id,
  b.series_name,
  b.currency,
  b.units_offered,
  b.units_subscribed,
  b.principal_per_unit,
  b.coupon_rate_bps,
  b.tenor_days,
  b.status,
  b.subscription_start,
  b.subscription_end,
  b.maturity_date,
  b.created_at,
  i.issuer_id,
  i.legal_name as issuer_name,  -- CRITICAL!
  i.wallet_address as issuer_wallet
FROM bonds b
LEFT JOIN issuers i ON b.issuer_id = i.issuer_id
WHERE b.status = $1
ORDER BY b.created_at DESC
LIMIT $2;
```

### Get Activity with Filters
```sql
-- Filter by wallet
SELECT * FROM audit_logs 
WHERE actor_wallet = $1 
ORDER BY timestamp DESC 
LIMIT $2;

-- Filter by bond
SELECT * FROM audit_logs 
WHERE target_entity_id = $1 
ORDER BY timestamp DESC 
LIMIT $2;

-- All activity
SELECT * FROM audit_logs 
ORDER BY timestamp DESC 
LIMIT $1;
```

---

## 🧪 **Test with curl**

```bash
# 1. Register Issuer
curl -X POST http://localhost:8080/v1/yield/issuer/register \
  -H "Content-Type: application/json" \
  -d '{
    "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
    "legal_name": "Acme Corporation",
    "jurisdiction": "Singapore",
    "contact_email": "treasury@acme.com"
  }'

# 2. Issue Bond
curl -X POST http://localhost:8080/v1/yield/bonds/issue \
  -H "Content-Type: application/json" \
  -d '{
    "issuer_id": "issuer_1731686400123",
    "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac",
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

# 3. List Bonds
curl http://localhost:8080/v1/yield/bonds?status=listed

# 4. Subscribe
curl -X POST http://localhost:8080/v1/yield/bonds/bond_1731686500456/subscribe \
  -H "Content-Type: application/json" \
  -d '{
    "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
    "units": 5,
    "amount": "5.0",
    "signature": "0x..."
  }'

# 5. Get Positions
curl http://localhost:8080/v1/yield/positions/0xABCDEF1234567890ABCDEF1234567890ABCDEF12

# 6. Get Activity
curl http://localhost:8080/v1/audit/logs?wallet=0xABCD...&limit=20

# 7. Pay Coupon
curl -X POST http://localhost:8080/v1/yield/bonds/bond_1731686500456/distribute-coupon \
  -H "Content-Type: application/json" \
  -d '{
    "bond_id": "bond_1731686500456",
    "issuer_wallet": "0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac"
  }'

# 8. Redeem
curl -X POST http://localhost:8080/v1/yield/bonds/bond_1731686500456/redeem \
  -H "Content-Type: application/json" \
  -d '{
    "investor_wallet": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
    "units": 5,
    "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"]
  }'
```

---

## ⚠️ **Common Mistakes to Avoid**

### 1. Missing `issuer_name`
**Wrong:**
```json
{ "bond_id": "bond_001", "issuer_id": "issuer_001", ... }
```

**Right:**
```json
{ 
  "bond_id": "bond_001", 
  "issuer_id": "issuer_001",
  "issuer_name": "Acme Corporation",  ← Frontend needs this!
  ...
}
```

### 2. Wrong NFT Format
**Wrong:**
```json
{ "nft_token_id": "12345" }  // Single string
```

**Right:**
```json
{ "nft_token_ids": ["12345", "12346", "12347", "12348", "12349"] }  // Array!
```

### 3. Missing Activity Title/Description
**Wrong:**
```json
{
  "log_id": "evt_123",
  "event_type": "subscription",
  "actor_wallet": "0x...",
  "timestamp": "..."
}
```

**Right:**
```json
{
  "log_id": "evt_123",
  "event_type": "subscription",
  "actor_wallet": "0x...",
  "event_data": {
    "title": "New Subscription",          ← Frontend displays this
    "description": "5 units by 0xABCD...", ← And this
    "amount": "5.0",
    "currency": "USDC"
  },
  "timestamp": "..."
}
```

### 4. String vs Number Types
**Frontend Expects:**
- `principal_per_unit`: STRING ("1.0")
- `coupon_rate_bps`: NUMBER (500)
- `units`: NUMBER (5)
- `amount`: STRING ("5.0") or NUMBER (5.0) - both work

---

## 📊 **Quick Reference Table**

| Field | Type | Example | Notes |
|-------|------|---------|-------|
| bond_id | string | "bond_1731686500456" | Unique identifier |
| issuer_name | string | "Acme Corporation" | Must JOIN with issuers! |
| principal_per_unit | string | "1.0" | Decimal as string |
| coupon_rate_bps | number | 500 | Basis points (500 = 5%) |
| units | number | 5 | Integer |
| nft_token_ids | string[] | ["12345", ...] | Array of token IDs |
| timestamp | string | "2025-11-15T10:00:00Z" | ISO 8601 format |
| status | string | "listed" | lowercase |

---

## ✅ **Validation Rules**

### Bond Issuance:
- units_offered > 0
- principal_per_unit > 0
- coupon_rate_bps >= 0 and <= 10000 (0-100%)
- tenor_days > 0
- subscription_end > subscription_start
- maturity_date > subscription_end

### Subscription:
- units > 0
- units <= (bond.units_offered - bond.units_subscribed)
- amount = units × bond.principal_per_unit
- wallet has sufficient USDC balance
- current_time >= subscription_start
- current_time <= subscription_end
- wallet passed compliance check

### Redemption:
- Wallet owns all nft_token_ids
- Bond is matured OR redeemable
- units <= investor's position

---

## 🎯 **Integration Test Script**

**Run this to verify API works:**

```bash
#!/bin/bash
# Save as test-api.sh

API_URL="http://localhost:8080/v1"

echo "1. Testing health..."
curl -s $API_URL/health | jq .

echo "\n2. Registering issuer..."
ISSUER_RESPONSE=$(curl -s -X POST $API_URL/yield/issuer/register \
  -H "Content-Type: application/json" \
  -d '{"issuer_wallet":"0x742d...","legal_name":"Test Corp","jurisdiction":"SG","contact_email":"test@test.com"}')
echo $ISSUER_RESPONSE | jq .
ISSUER_ID=$(echo $ISSUER_RESPONSE | jq -r '.issuer_id')

echo "\n3. Issuing bond..."
BOND_RESPONSE=$(curl -s -X POST $API_URL/yield/bonds/issue \
  -H "Content-Type: application/json" \
  -d "{\"issuer_id\":\"$ISSUER_ID\",\"issuer_wallet\":\"0x742d...\",\"series_name\":\"Test Bond\",\"currency\":\"USDC\",\"principal_per_unit\":\"1.0\",\"units_offered\":100,\"coupon_rate_bps\":500,\"coupon_frequency\":\"BULLET\",\"tenor_days\":7,\"subscription_start\":\"2025-11-15T00:00:00Z\",\"subscription_end\":\"2025-11-22T00:00:00Z\",\"transferability\":\"RESTRICTED\"}")
echo $BOND_RESPONSE | jq .
BOND_ID=$(echo $BOND_RESPONSE | jq -r '.bond_id')

echo "\n4. Listing bonds..."
curl -s "$API_URL/yield/bonds?status=listed" | jq '.bonds[0]'

echo "\n5. Subscribing..."
curl -s -X POST $API_URL/yield/bonds/$BOND_ID/subscribe \
  -H "Content-Type: application/json" \
  -d '{"investor_wallet":"0xABCD...","units":5,"amount":"5.0"}' | jq .

echo "\n6. Getting positions..."
curl -s "$API_URL/yield/positions/0xABCD..." | jq .

echo "\n7. Getting activity..."
curl -s "$API_URL/audit/logs?limit=5" | jq '.logs[0]'

echo "\n✅ All tests complete!"
```

Run with:
```bash
chmod +x test-api.sh
./test-api.sh
```

---

## 📝 **Postman Collection**

**Import this into Postman:**

```json
{
  "info": { "name": "Zyn Bond API", "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  "item": [
    {
      "name": "Register Issuer",
      "request": {
        "method": "POST",
        "header": [{ "key": "Content-Type", "value": "application/json" }],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"issuer_wallet\": \"0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac\",\n  \"legal_name\": \"Acme Corporation\",\n  \"jurisdiction\": \"Singapore\",\n  \"contact_email\": \"treasury@acme.com\"\n}"
        },
        "url": { "raw": "{{baseUrl}}/yield/issuer/register", "host": ["{{baseUrl}}"], "path": ["yield", "issuer", "register"] }
      }
    },
    {
      "name": "Issue Bond",
      "request": {
        "method": "POST",
        "header": [{ "key": "Content-Type", "value": "application/json" }],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"issuer_id\": \"{{issuer_id}}\",\n  \"issuer_wallet\": \"0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89Ac\",\n  \"series_name\": \"Q1 2025 Working Capital\",\n  \"currency\": \"USDC\",\n  \"principal_per_unit\": \"1.0\",\n  \"units_offered\": 100,\n  \"coupon_rate_bps\": 500,\n  \"coupon_frequency\": \"BULLET\",\n  \"tenor_days\": 7,\n  \"subscription_start\": \"2025-11-15T00:00:00Z\",\n  \"subscription_end\": \"2025-11-22T00:00:00Z\",\n  \"transferability\": \"RESTRICTED\"\n}"
        },
        "url": { "raw": "{{baseUrl}}/yield/bonds/issue", "host": ["{{baseUrl}}"], "path": ["yield", "bonds", "issue"] }
      }
    },
    {
      "name": "List Bonds",
      "request": {
        "method": "GET",
        "url": { "raw": "{{baseUrl}}/yield/bonds?status=listed&limit=50", "host": ["{{baseUrl}}"], "path": ["yield", "bonds"], "query": [{ "key": "status", "value": "listed" }, { "key": "limit", "value": "50" }] }
      }
    }
  ],
  "variable": [
    { "key": "baseUrl", "value": "http://localhost:8080/v1" }
  ]
}
```

Save as `zyn-api.postman_collection.json` and import to Postman.

---

**Use these samples to ensure your API returns exactly what the frontend expects!** ✅

