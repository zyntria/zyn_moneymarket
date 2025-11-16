// ARC Testnet contract addresses
// These match the backend configuration
export const CONTRACTS = {
  // USDC on ARC Testnet (placeholder - update when USDC is deployed)
  USDC: process.env.NEXT_PUBLIC_USDC_CONTRACT || '0x0000000000000000000000000000000000000000',
  
  // Your deployed ARCYieldBond contract (placeholder - update when deployed)
  BOND: process.env.NEXT_PUBLIC_BOND_CONTRACT || '0x0000000000000000000000000000000000000000',
  
  // ARCComplianceOracle (placeholder - update when deployed)
  COMPLIANCE_ORACLE: process.env.NEXT_PUBLIC_COMPLIANCE_ORACLE || '0x0000000000000000000000000000000000000000',
  
  // ARCYieldBondNFT - DEPLOYED! ✅
  // This matches backend BOND_NFT_CONTRACT env var
  NFT: process.env.NEXT_PUBLIC_NFT_CONTRACT || '0x035667589F3eac34089dc0e4155A768b9b448EE7',
}

