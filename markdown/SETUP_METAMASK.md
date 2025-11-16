# MetaMask Setup Guide for Zyn Platform

**Get MetaMask working in 3 minutes**

---

## ⚠️ **Current Issue**

You're seeing a wallet address (`0x7E33...1BdF`) but MetaMask isn't prompting.

**Why?**
- Either you don't have MetaMask installed
- OR wagmi is auto-reconnecting from cached state

---

## ✅ **Solution: Install & Configure MetaMask**

### **Step 1: Install MetaMask (1 min)**

**Go to:** https://metamask.io/download/

**Install for your browser:**
- Chrome: https://chrome.google.com/webstore/detail/metamask/nkbihfbeogaeaoehlefnkodbefgpgknn
- Firefox: https://addons.mozilla.org/en-US/firefox/addon/ether-metamask/
- Brave: Same as Chrome
- Edge: Same as Chrome

**After install:**
1. Click the MetaMask fox icon
2. Create new wallet OR import existing
3. Set password
4. Save recovery phrase (IMPORTANT!)

---

### **Step 2: Add ARC Testnet to MetaMask (2 min)**

**Option A - Manual Add:**

1. Open MetaMask
2. Click network dropdown (top-left, says "Ethereum Mainnet")
3. Click "Add Network"
4. Click "Add a network manually"
5. Enter these details:

```
Network Name: ARC Testnet
RPC URL: https://rpc-testnet.arc.network
Chain ID: 58084
Currency Symbol: ARC
Block Explorer: https://testnet.arcscan.app
```

6. Click "Save"
7. Switch to "ARC Testnet"

**Option B - Auto-Add (when you connect):**
1. Just click "Connect Wallet" on the site
2. MetaMask will prompt to add the network
3. Click "Approve" to add ARC Testnet
4. Click "Switch Network"

---

### **Step 3: Get Test Tokens (Optional)**

**For testing transactions, you'll need:**
- ARC (for gas fees)
- USDC (for bond purchases)

**Get from faucets:**
```
ARC Faucet: [Ask your team for testnet ARC faucet]
USDC Faucet: [Ask your team for testnet USDC faucet]
```

---

## 🧪 **Test Connection**

### **Clear Old State First:**

1. Open http://localhost:3000
2. Open browser console (F12)
3. Run: `localStorage.clear()`
4. Refresh page

### **Connect Fresh:**

1. Click "Connect Wallet" button
2. **MetaMask should pop up!**
3. Click "Next"
4. Click "Connect"
5. **You're connected!** ✅

### **Verify:**

- Top-right shows: `0xYOUR...ADDRESS`
- Click it → See your actual address
- See your ARC balance
- Can copy address, view on explorer

---

## 🐛 **Troubleshooting**

### **"MetaMask doesn't pop up"**

**Check:**
1. Is MetaMask extension installed? (Look for fox icon in browser toolbar)
2. Is MetaMask unlocked? (Click fox icon, enter password)
3. Are you on the right network? (Should show "ARC Testnet")

**Fix:**
```
1. Click MetaMask fox icon
2. Enter password to unlock
3. Switch to "ARC Testnet"
4. Go back to http://localhost:3000
5. Click "Connect Wallet" again
```

### **"Still showing old address"**

**Clear wagmi cache:**
```javascript
// In browser console (F12)
localStorage.removeItem('wagmi.store')
localStorage.removeItem('wagmi.cache')
localStorage.removeItem('wagmi.connected')
location.reload()
```

### **"MetaMask shows wrong network"**

1. Click MetaMask icon
2. Click network dropdown
3. Select "ARC Testnet"
4. Refresh page

---

## ✅ **What Should Work**

Once MetaMask is installed and configured:

1. **Click "Connect Wallet"**
   - MetaMask popup appears
   - Shows "Zyn" wants to connect
   - Click "Connect"

2. **See Your Address**
   - Shows in top-right: `0xYOUR...ADDR`
   - Click dropdown to see full address
   - Shows your ARC balance

3. **Try Transactions**
   - Subscribe to bond → MetaMask prompts to sign
   - Redeem bond → MetaMask prompts to sign
   - All blockchain interactions go through MetaMask

---

## 🎯 **Current Platform Status**

### ✅ **Working:**
- Database: Neon PostgreSQL initialized
- API: Railway backend URL configured
- UI: All screens built and polished
- AI: OpenAI endpoint ready (needs key)

### 🔧 **Needs MetaMask:**
- Wallet connection (install MetaMask first!)
- Transaction signing
- Balance display

---

## 📝 **Quick Setup Checklist**

- [ ] MetaMask extension installed
- [ ] MetaMask wallet created/imported
- [ ] ARC Testnet network added
- [ ] Switched to ARC Testnet
- [ ] .env.local file created
- [ ] Database initialized (✅ DONE)
- [ ] Server running on port 3000
- [ ] Tested "Connect Wallet" button

---

## 🚀 **Once MetaMask is Ready:**

**Test Flow:**
1. ✅ Connect wallet → See your address
2. ✅ Browse marketplace → See bonds from API
3. ✅ Click bond → See details
4. ✅ Click subscribe → MetaMask prompts to sign
5. ✅ Approve → USDC transfers, NFT mints
6. ✅ Check portfolio → See your position
7. ✅ AI assistance → Ask questions, get smart answers

---

**Install MetaMask first, then everything will work!** 🦊✨

**MetaMask Download:** https://metamask.io/download/

