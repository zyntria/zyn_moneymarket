# ⚡ Quick Fix for Dev Server

## The Problem

Next.js 16.0.3 uses Turbopack by default and tries to scan `/Users/iamreechi/Downloads` which has permission issues.

## ✅ Easiest Solution: Move Project

The **fastest fix** is to move the project outside Downloads:

```bash
# Move project to a better location
cd /Users/iamreechi/Downloads/arcpay-demo-starter
mv zyn-moneymarket ~/zyn-moneymarket

# Then start dev server
cd ~/zyn-moneymarket
npm run dev
```

## Alternative: Use Next.js 14 (Webpack)

If you want to keep it in Downloads, downgrade to Next.js 14:

```bash
cd zyn-moneymarket
rm -rf node_modules package-lock.json
npm install next@14.2.18 react@18 react-dom@18
npm install
npm run dev
```

Next.js 14 uses Webpack (not Turbopack), so it won't have permission issues.

---

## Current Status

- ✅ Balance display fixed (shows real MetaMask balance)
- ✅ Subscribe endpoint tested and working
- ✅ All APIs implemented
- ⚠️ Dev server needs project moved OR Next.js downgraded

**Recommendation:** Move project to `~/zyn-moneymarket` for cleanest solution.

