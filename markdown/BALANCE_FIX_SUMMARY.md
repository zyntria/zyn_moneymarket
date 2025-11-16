# ✅ Balance Display Fix - Summary

## Problem
The subscribe dialog was showing a hardcoded balance of `10,000 USDC` instead of the actual MetaMask wallet balance.

## Solution
Updated `components/investor/subscribe-dialog.tsx` to use `useBalance` hook from wagmi to fetch the real wallet balance.

### Changes Made:

1. **Added imports:**
   ```typescript
   import { useAccount, useBalance } from 'wagmi'
   import { formatUnits } from 'viem'
   ```

2. **Replaced hardcoded balance:**
   ```typescript
   // Before:
   const userBalance = 10000 // Mock balance - TODO: Get from useBalance
   
   // After:
   const { data: balance, isLoading: balanceLoading } = useBalance({
     address,
   })
   
   const userBalance = balance 
     ? parseFloat(formatUnits(balance.value, balance.decimals))
     : 0
   ```

3. **Updated balance display:**
   - Shows "Loading..." while fetching balance
   - Displays actual balance with proper formatting
   - Shows native token symbol (ARC) or falls back to bond currency

## Current Behavior

- ✅ Shows actual wallet balance from MetaMask
- ✅ Displays loading state while fetching
- ✅ Formats balance with 2 decimal places
- ✅ Shows native ARC token balance

## Future Enhancement

For USDC/EURC token balances, you'll need to use `useBalance` with the token address:

```typescript
const { data: usdcBalance } = useBalance({
  address,
  token: '0xUSDC_CONTRACT_ADDRESS', // USDC token address on ARC
})
```

## Testing

1. Connect MetaMask wallet
2. Open subscribe dialog
3. Verify balance shows actual wallet balance (not 10,000)
4. Balance should update when wallet changes

---

**Status:** ✅ Fixed - Balance now shows actual MetaMask wallet balance

