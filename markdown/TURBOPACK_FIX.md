# 🔧 Turbopack Permission Error - Fix

## Problem

Next.js 16.0.3 uses Turbopack by default and tries to scan `/Users/iamreechi/Downloads` which has permission issues.

## Solution Options

### Option 1: Downgrade to Next.js 14 (Uses Webpack) ✅ RECOMMENDED

```bash
cd zyn-moneymarket
npm install next@14.2.18
npm run dev
```

Next.js 14 uses Webpack by default, avoiding Turbopack entirely.

### Option 2: Move Project Outside Downloads

```bash
# Move to a location without permission issues
mv zyn-moneymarket ~/Projects/zyn-moneymarket
cd ~/Projects/zyn-moneymarket
npm run dev
```

### Option 3: Fix Downloads Permissions (Requires Admin)

```bash
sudo chmod 755 ~/Downloads
```

---

## Quick Fix (What We're Doing)

Downgrading to Next.js 14 which uses Webpack:

```bash
npm install next@14.2.18
npm run dev
```

This will use Webpack instead of Turbopack, avoiding the permission error.

