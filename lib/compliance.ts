/**
 * Compliance API Client
 * Integrates with backend compliance checks (Elliptic)
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1'

export interface ComplianceResult {
  wallet: string
  status: 'approved' | 'flagged' | 'rejected'
  risk_score: number
  checks: {
    sanctions: boolean
    high_risk: boolean
    fraud: boolean
  }
  message: string
  timestamp: string
}

export interface ComplianceCheckRequest {
  wallet_address: string
}

export interface BatchComplianceRequest {
  wallets: string[]
}

/**
 * Check single wallet compliance
 */
export async function checkWalletCompliance(
  walletAddress: string
): Promise<ComplianceResult> {
  const response = await fetch(`${API_BASE_URL}/compliance/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wallet_address: walletAddress }),
  })

  if (!response.ok) {
    throw new Error('Compliance check failed')
  }

  return response.json()
}

/**
 * Check multiple wallets (batch)
 */
export async function checkBatchCompliance(
  wallets: string[]
): Promise<ComplianceResult[]> {
  const response = await fetch(`${API_BASE_URL}/compliance/check-batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wallets }),
  })

  if (!response.ok) {
    throw new Error('Batch compliance check failed')
  }

  const data = await response.json()
  return data.results
}

/**
 * Helper: Check if wallet passes compliance
 */
export function isWalletApproved(result: ComplianceResult): boolean {
  return result.status === 'approved'
}

/**
 * Helper: Get risk level label
 */
export function getRiskLevel(riskScore: number): {
  level: 'low' | 'medium' | 'high'
  color: string
  label: string
} {
  if (riskScore < 25) {
    return { level: 'low', color: 'green', label: 'Low Risk' }
  } else if (riskScore < 70) {
    return { level: 'medium', color: 'yellow', label: 'Medium Risk' }
  } else {
    return { level: 'high', color: 'red', label: 'High Risk' }
  }
}

