# 🚀 Setup Right Now - 3 Easy Steps

**Get your platform running in 5 minutes**

---

## Step 1: Create .env.local (2 minutes)

```bash
cd /Users/aonullahi/Documents/WebProjects/zyn-bonds/new_design

# Copy the template
cp env.example .env.local

# Open in your editor
# Add your OpenAI key when you have it
```

**Your .env.local should look like:**
```bash
# API Configuration (Your Deployed Backend) ✅
NEXT_PUBLIC_API_URL=https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1

# Neon Database ✅ (Already configured)
DATABASE_URL=postgresql://neondb_owner:npg_FJEQz64sScOr@ep-dry-paper-abfrrye5-pooler.eu-west-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require

# OpenAI (Add your key when ready)
OPENAI_API_KEY=sk-YOUR_KEY_HERE

# ARC Network ✅ (Already configured)
NEXT_PUBLIC_CHAIN_ID=412346
NEXT_PUBLIC_CHAIN_NAME=ARC Testnet
NEXT_PUBLIC_RPC_URL=https://rpc.arc.network

# WalletConnect - NOT NEEDED for MetaMask!
# Only needed for mobile wallets (Rainbow, Trust Wallet)
# You can skip this completely for demo!
```

---

## Step 2: Initialize Database (1 minute)

```bash
# This creates all tables on your Neon database
npx ts-node scripts/init-db.ts
```

**You should see:**
```
🚀 Initializing Zyn Bond Marketplace database...

✅ Database initialized successfully!

Tables created:
  - issuers
  - bonds
  - subscriptions
  - audit_logs

Indexes created for performance

Ready to use! 🎉
```

---

## Step 3: Start Server (30 seconds)

```bash
# Make sure you're on port 3000 only
pkill -9 node
npm run dev -- --port 3000
```

**Wait 10 seconds for compilation, then:**

Open **http://localhost:3000** 🚀

---

## ✅ **What Works RIGHT NOW**

### **Without OpenAI Key:**
- ✅ Beautiful UI loads
- ✅ Wallet connection to MetaMask works
- ✅ Marketplace loads bonds from your Railway API
- ✅ Can browse all pages
- ✅ AI uses local pattern matching (fallback)

### **With OpenAI Key:**
- ✅ All above features PLUS
- ✅ AI gives intelligent, context-aware responses
- ✅ AI calculates earnings accurately
- ✅ AI explains bonds in detail
- ✅ AI understands @bond mentions

---

## 🧪 **Test Checklist**

### **Test 1: Wallet Connection**
1. Open http://localhost:3000
2. Click "Connect Wallet" (top-right)
3. MetaMask should pop up
4. **If MetaMask doesn't open:** Install MetaMask extension
5. Once connected, see your wallet address ✅

### **Test 2: Marketplace Loads from API**
1. Click "Browse Marketplace"
2. Should call: `https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1/yield/bonds`
3. Check browser console (F12) → Network tab
4. Should see API request
5. If bonds exist in your database → They display ✅
6. If no bonds → Shows "No bonds found" (expected!)

### **Test 3: AI Assistant (Once you add key)**
1. Expand sidebar (click `<` button)
2. Click "AI Assistant" tab
3. Type: "Explain what bonds are"
4. Should get OpenAI response ✅
5. Type: "How much will I earn from 5 USDC?"
6. AI calculates and explains ✅

---

## 🔧 **Troubleshooting**

### "Wallet not connecting"
**Solution:**
- Install MetaMask extension
- MetaMask is the easiest (no WalletConnect ID needed!)
- For mobile wallets, you'd need WalletConnect, but skip for now

### "API not loading bonds"
**Check:**
```bash
# Test your API directly
curl https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1/yield/bonds?status=listed

# Should return JSON with bonds array
# If empty, your database needs sample data
```

**Solution:**
- Your backend dev needs to seed database with sample bonds
- OR use the SQL from API_SAMPLES.md to insert test data

### "AI not responding"
**Check:**
1. Did you add `OPENAI_API_KEY` in .env.local?
2. Is it a valid key starting with `sk-`?
3. Check browser console for errors

**Fallback:**
- AI works locally without OpenAI (pattern matching)
- Won't be as smart but functional for demo

---

## 📞 **WalletConnect Question Answered**

### **Do you NEED WalletConnect?**

**NO!** For demo with MetaMask browser extension.

**YES, only if** you want to support:
- Mobile wallets (Rainbow, Trust Wallet, Coinbase Wallet)
- Wallet apps on phones
- QR code scanning to connect

### **For Your Demo:**
**Just use MetaMask browser extension** - No third-party service needed! ✅

### **If You Want Mobile Wallets Later:**
1. Go to https://cloud.walletconnect.com
2. Create free account
3. Create new project
4. Copy Project ID
5. Add to .env.local

But for now: **Skip it!** MetaMask works perfectly without it.

---

## 🎯 **Your Exact Next Steps**

### **Right Now (5 min):**
```bash
# 1. Create .env.local
cd /Users/aonullahi/Documents/WebProjects/zyn-bonds/new_design
cp env.example .env.local

# 2. The deployed API URL is already in env.example, so you're good!

# 3. Initialize database
npx ts-node scripts/init-db.ts

# 4. Start frontend
pkill -9 node
npm run dev -- --port 3000

# 5. Test wallet
# Open http://localhost:3000
# Click "Connect Wallet"
# MetaMask should pop up!
```

### **When You Get OpenAI Key:**
```bash
# Edit .env.local
nano .env.local

# Change this line:
OPENAI_API_KEY=sk-YOUR_ACTUAL_KEY_HERE

# Restart server
pkill -9 node
npm run dev -- --port 3000

# Test AI
# Expand sidebar → AI tab → Type message
# Should get intelligent OpenAI responses!
```

---

## 🎉 **Summary**

✅ **API URL:** Already configured (Railway deployment)
✅ **Database:** Neon PostgreSQL ready
✅ **Wallet:** MetaMask works (no WalletConnect needed!)
✅ **AI:** OpenAI endpoint created (just add key)
✅ **Documentation:** 11 comprehensive guides
✅ **Demo:** Can run TODAY with existing API

**Just run the 3 steps above and you're live!** 🚀

---

**Questions?**
- Wallet issues → Use MetaMask browser extension
- API issues → Check INTEGRATION_GUIDE.md
- Setup issues → Check BACKEND_QUICKSTART.md

**You're ready to demo!** 🎬

