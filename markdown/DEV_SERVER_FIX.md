# 🔧 Dev Server Fix - Turbopack Permission Error

## Problem

Next.js dev server was failing with:
```
Error [TurbopackInternalError]: reading dir /Users/iamreechi/Downloads
Operation not permitted (os error 1)
```

## Solutions Applied

### 1. Disabled Turbopack (Quick Fix) ✅

**Updated `package.json`:**
```json
"dev": "next dev --no-turbo"
```

This uses Webpack instead of Turbopack, which avoids the permission issue.

### 2. Fixed Next.js Config ✅

**Updated `next.config.mjs`:**
- Removed invalid `experimental.turbo` config (not supported in Next.js 16.0.3)
- Added comment about using webpack

### 3. Node.js Version Issue ⚠️

**Problem:** You're using Node.js 16.20.1, but Next.js 16 requires Node.js >= 20.9.0

**Solution:**
```bash
# Switch to Node.js 20 or 22
nvm use 20
# OR
nvm use 22

# Then start dev server
npm run dev
```

---

## Quick Start

```bash
cd zyn-moneymarket

# 1. Switch to Node.js 20+
nvm use 20

# 2. Start dev server (uses webpack, not turbopack)
npm run dev
```

The `--no-turbo` flag uses Webpack instead of Turbopack, which:
- ✅ Avoids permission errors
- ✅ More stable
- ✅ Slightly slower but still fast enough

---

## Alternative: Fix Permissions (Advanced)

If you want to use Turbopack later:

1. **Move project outside Downloads:**
   ```bash
   mv zyn-moneymarket ~/Projects/zyn-moneymarket
   ```

2. **Or fix Downloads permissions:**
   ```bash
   chmod 755 ~/Downloads
   ```

But for now, using `--no-turbo` is the easiest solution.

---

## Status

✅ Dev server config fixed  
⚠️ Need Node.js 20+ (run `nvm use 20`)  
✅ Ready to start!

