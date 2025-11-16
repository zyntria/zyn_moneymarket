# Zyn Bond Marketplace

**Institutional-Grade Bond Marketplace on ARC Network**

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8)](https://tailwindcss.com/)

---

## 🎯 Overview

Zyn enables companies to issue compliant tokenized bonds and investors to access institutional-grade fixed income on blockchain.

**Key Features:**
- 🏦 Institutional bond issuance with automated compliance (Elliptic KYC/AML)
- 💰 Investor marketplace with transparent yields and instant settlement
- 🎫 NFT bond certificates (ERC-721) representing ownership
- 🤖 AI-powered assistant (OpenAI GPT-4) for intelligent guidance
- ⚡ Real-time activity feed for all platform events
- 🌉 Multi-chain support via Circle CCTP (8+ networks)

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or pnpm
- MetaMask browser extension
- OpenAI API key (optional for AI features)

### Installation

```bash
# Install dependencies
npm install --legacy-peer-deps

# Copy environment template
cp env.example .env.local

# Edit .env.local and add:
# - Your OpenAI API key (for AI assistant)
# - Other config is already set!

# Initialize database (creates tables on Neon)
node scripts/init-db.js

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) 🚀

---

## 📚 Documentation

**Complete guides in this repository:**

- **START_HERE.md** - Quick overview (read first!)
- **SETUP_NOW.md** - 5-minute setup guide
- **SETUP_METAMASK.md** - MetaMask installation guide
- **API_GAP_ANALYSIS.md** - Backend API status (90% complete!)
- **API_SAMPLES.md** - Sample requests/responses for backend
- **INTEGRATION_GUIDE.md** - Frontend ↔ Backend wiring
- **BACKEND_IMPLEMENTATION_GUIDE.md** - Complete technical spec
- **BACKEND_CHECKLIST.md** - 60-task tracker
- **API_FLOW_DIAGRAM.md** - Visual data flows
- **IMPLEMENTATION_COMPLETE.md** - Final status

---

## 🏗️ Tech Stack

**Frontend:**
- Next.js 16 (App Router, Turbopack)
- React 19 with TypeScript
- Tailwind CSS with OKLCh color system
- shadcn/ui components
- wagmi for wallet connection

**Backend Integration:**
- PostgreSQL (Neon serverless)
- OpenAI GPT-4 for AI assistant
- Circle CCTP for cross-chain
- Elliptic for compliance

**Blockchain:**
- ARC Network (Testnet)
- Smart contracts for bond lifecycle
- ERC-721 NFTs for bond certificates

---

## 🎨 Features

### **For Issuers:**
- Register as verified issuer with KYC/AML
- Issue bonds with custom terms (currency, APY, tenor)
- View all subscribers and their positions
- Distribute coupons to NFT holders
- Track analytics and performance

### **For Investors:**
- Browse institutional-grade bond marketplace
- Subscribe to bonds with transparent terms
- Receive NFT certificates representing ownership
- View portfolio with all positions
- Redeem at maturity for principal + coupon
- AI assistant for help and calculations

---

## 🛠️ Development

```bash
# Development server
npm run dev

# Production build
npm run build

# Start production
npm run start

# Initialize database
node scripts/init-db.js

# Type checking
npm run type-check
```

---

## 🌐 Environment Variables

See `env.example` for full list. Key variables:

```bash
NEXT_PUBLIC_API_URL=https://your-api.railway.app/v1
DATABASE_URL=postgresql://...
OPENAI_API_KEY=sk-...
NEXT_PUBLIC_CHAIN_ID=58084
NEXT_PUBLIC_RPC_URL=https://rpc-testnet.arc.network
```

---

## 📊 Project Structure

```
new_design/
├── app/                      # Next.js pages
│   ├── page.tsx             # Landing page
│   ├── marketplace/         # Investor marketplace + portfolio
│   ├── issuer/              # Issuer dashboard + bond creation
│   └── api/chat/            # AI assistant endpoint
├── components/              # React components
│   ├── investor/           # Marketplace, portfolio, subscribe
│   ├── issuer/             # Dashboard, issue bond
│   ├── ui/                 # shadcn components
│   ├── top-bar.tsx         # Main navigation
│   ├── right-sidebar.tsx   # Activity + AI panel
│   └── connect-wallet.tsx  # Wallet connection
├── lib/                     # Utilities
│   ├── api.ts              # API client with TypeScript interfaces
│   ├── db.ts               # Database connection
│   ├── wagmi-config.ts     # Wallet configuration
│   └── compliance.ts       # KYC/AML helpers
├── scripts/
│   └── init-db.js          # Database initialization
├── styles/
│   └── globals.css         # Design system (OKLCh colors)
└── [12 documentation files]
```

---

## 🧪 Testing

### Manual Testing:
1. Start server: `npm run dev`
2. Open http://localhost:3000
3. Connect MetaMask
4. Browse marketplace
5. Subscribe to bond
6. Check portfolio

### With Backend:
- Ensure backend is running on configured URL
- Test API calls in browser Network tab
- Verify response formats match TypeScript interfaces

---

## 🤝 Contributing

### Backend Team:
- Read `API_GAP_ANALYSIS.md` - shows 90% of API exists!
- Read `API_SAMPLES.md` - exact formats needed
- Add `issuer_name` to bond responses (1 SQL JOIN)
- Add `wallet` filter to audit logs

### Frontend Team:
- All UI components ready
- Wire up remaining API calls
- Test with real backend
- Add error handling

---

## 📝 License

Proprietary - Zyn Platform

---

## 🔗 Links

- **Demo:** http://localhost:3000
- **API:** https://arc-fx-infrastructure-api-production-31b7.up.railway.app
- **Explorer:** https://testnet.arcscan.app
- **Docs:** See 12 markdown files in root

---

## 🏆 Built For

Institutional finance on blockchain. Professional-grade UI, compliance-first architecture, and production-ready code.

**Demo Day Ready!** 🎬

