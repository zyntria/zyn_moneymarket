import { http, createConfig, fallback } from 'wagmi'
import { defineChain } from 'viem'

// ARC Testnet Chain Definition
export const arcTestnet = defineChain({
  id: 5042002, // Correct Arc Testnet Chain ID
  name: 'ARC Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'USDC',
    symbol: 'USDC',
  },
  rpcUrls: {
    default: {
      http: [
        // Primary: Official Arc RPC
        'https://rpc.testnet.arc.network',
        // Fallback 1: Blockdaemon
        'https://rpc.blockdaemon.testnet.arc.network',
        // Fallback 2: dRPC
        'https://rpc.drpc.testnet.arc.network',
        // Fallback 3: QuickNode (if configured)
        process.env.NEXT_PUBLIC_ARC_RPC_URL || 
        'https://billowing-necessary-needle.arc-testnet.quiknode.pro/3bcffa6b3a761e774b11ca6e9f04080d1a5aecad',
      ],
    },
  },
  blockExplorers: {
    default: { name: 'ArcScan', url: 'https://testnet.arcscan.app' },
  },
  testnet: true,
})

// Create wagmi config with fallback transports (automatic retry across RPCs)
export const config = createConfig({
  chains: [arcTestnet],
  transports: {
    [arcTestnet.id]: fallback([
      http('https://rpc.testnet.arc.network', {
        timeout: 10_000, // 10 second timeout
        retryCount: 2,
        retryDelay: 500, // 500ms between retries
      }),
      http('https://rpc.blockdaemon.testnet.arc.network', {
        timeout: 10_000,
        retryCount: 2,
        retryDelay: 500,
      }),
      http('https://rpc.drpc.testnet.arc.network', {
        timeout: 10_000,
        retryCount: 2,
        retryDelay: 500,
      }),
      http(process.env.NEXT_PUBLIC_ARC_RPC_URL || 'https://billowing-necessary-needle.arc-testnet.quiknode.pro/3bcffa6b3a761e774b11ca6e9f04080d1a5aecad', {
        timeout: 10_000,
        retryCount: 2,
        retryDelay: 500,
      }),
    ], {
      rank: false, // Don't rank by speed, use order as-is
    }),
  },
})


