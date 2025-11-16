/**
 * ZynFX API Client
 * Connects to the ZynFX Infrastructure API yield endpoints
 */

// Use NEXT_PUBLIC_API_BASE_URL (matches vercel.json) or fallback to localhost for dev
// IMPORTANT: In production, this MUST be set in Vercel dashboard environment variables
const getAPIBaseURL = () => {
  // Check environment variables (priority order)
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL
  }
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL
  }
  
  // Client-side: check if we're on localhost
  if (typeof window !== 'undefined') {
    const isLocalhost = window.location.hostname === 'localhost' || 
                       window.location.hostname === '127.0.0.1'
    if (isLocalhost) {
      return 'http://localhost:4000/v1'
    }
  }
  
  // Default to production (for SSR and production builds)
  return 'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1'
}

const API_BASE_URL = getAPIBaseURL()

// Debug log (only in development)
if (process.env.NODE_ENV === 'development') {
  console.log('[API Client] Using API URL:', API_BASE_URL)
}

export interface ApiResponse<T> {
  data?: T
  error?: string
  success: boolean
}

// ============================================================================
// CURRENCY APIs
// ============================================================================

export interface Currency {
  symbol: string
  name: string
  contract: string
  decimals: number
  type: string
  blockchain: string
  available?: boolean
  note?: string
}

export interface CurrenciesResponse {
  currencies: Currency[]
  total: number
  network: string
}

export async function getCurrencies(): Promise<ApiResponse<CurrenciesResponse>> {
  try {
    const response = await fetch(`${API_BASE_URL}/currencies`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to fetch currencies' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

// ============================================================================
// ISSUER APIs
// ============================================================================

export interface IssuerRegistration {
  issuer_wallet: string
  legal_name: string
  jurisdiction: string
  contact_email: string
  kyc_hash?: string
}

export interface IssuerResponse {
  issuer_id: string
  issuer_wallet: string
  legal_name: string
  jurisdiction: string
  status: string
  registered_at: string
}

export async function registerIssuer(data: IssuerRegistration): Promise<ApiResponse<IssuerResponse>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/issuer/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to register issuer' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

// ============================================================================
// BOND APIs
// ============================================================================

export interface BondIssuance {
  issuer_id: string
  issuer_wallet: string
  currency: 'USDC' | 'EURC' | 'USYC' | 'JPYC' | 'BRLA'
  series_name: string
  principal_per_unit: string
  units_offered: number
  coupon_rate_bps: number
  coupon_frequency: 'MONTHLY' | 'QUARTERLY' | 'BULLET'
  tenor_days: number
  subscription_start: string
  subscription_end: string
  transferability: 'SOULBOUND' | 'RESTRICTED' | 'FREELY'
  disclosure_uri?: string
}

export interface Bond {
  bond_id: string
  series_name: string
  currency: string
  units_offered: number
  units_subscribed: number
  subscription_end: string
  status: string // Can be 'DRAFT' | 'OPEN' | 'CLOSED' | 'ACTIVE' | 'MATURED' | 'DEFAULTED' | 'listed'
  
  // Optional fields that may or may not be present
  issuer_id?: string
  issuer_name?: string
  principal_per_unit?: string
  coupon_rate_bps?: number
  apy?: string // API returns this instead of coupon_rate_bps in list view
  coupon_frequency?: string
  tenor_days?: number
  subscription_start?: string
  issue_date?: string
  maturity_date?: string
  nft_contract?: string
  transferability?: string
  total_raised?: string
}

// Helper function to get coupon rate in bps from bond
export function getCouponRateBps(bond: Bond): number {
  if (bond.coupon_rate_bps) return bond.coupon_rate_bps
  if (bond.apy) return parseFloat(bond.apy) * 100
  return 0
}

// Helper function to format APY
export function formatAPY(bond: Bond): string {
  if (bond.apy) return `${parseFloat(bond.apy).toFixed(2)}%`
  if (bond.coupon_rate_bps) return `${(bond.coupon_rate_bps / 100).toFixed(2)}%`
  return 'N/A'
}

export async function issueBond(data: BondIssuance): Promise<ApiResponse<Bond>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/bonds/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to issue bond' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

export interface BondsFilter {
  status?: string
  currency?: string
  issuer_id?: string
  page?: number
  limit?: number
}

export interface BondsListResponse {
  bonds: Bond[]
  total: number
  page: number
  limit: number
}

export async function listBonds(filters?: BondsFilter): Promise<ApiResponse<BondsListResponse>> {
  try {
    const params = new URLSearchParams()
    if (filters?.status) params.append('status', filters.status)
    if (filters?.currency) params.append('currency', filters.currency)
    if (filters?.issuer_id) params.append('issuer_id', filters.issuer_id)
    if (filters?.page) params.append('page', filters.page.toString())
    if (filters?.limit) params.append('limit', filters.limit.toString())

    const url = `${API_BASE_URL}/yield/bonds?${params.toString()}`
    console.log('Fetching bonds from:', url)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeoutId)

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to fetch bonds' }
    }

    const result = await response.json()
    console.log('Bonds response:', result)
    
    // Transform API response to match expected format
    // API returns { items: [], page_size } but we expect { bonds: [], limit }
    const transformedResult: BondsListResponse = {
      bonds: result.items || result.bonds || [],
      total: result.total || 0,
      page: result.page || 1,
      limit: result.page_size || result.limit || 50
    }
    
    console.log('Transformed result:', transformedResult)
    return { success: true, data: transformedResult }
  } catch (error: any) {
    console.error('Error fetching bonds:', error)
    if (error.name === 'AbortError') {
      return { success: false, error: 'Request timeout - is the API running at http://localhost:4000?' }
    }
    return { success: false, error: `Network error: ${error.message}` }
  }
}

export async function getBond(bondId: string): Promise<ApiResponse<Bond>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/bonds/${bondId}`)

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to fetch bond' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

// ============================================================================
// SUBSCRIPTION APIs
// ============================================================================

export interface BondSubscription {
  investor_wallet: string
  units: number
  payment_currency: 'USDC' | 'EURC' | 'USYC' | 'JPYC' | 'BRLA'
  require_compliance?: boolean
}

export interface SubscriptionResponse {
  subscription_id: string
  bond_id: string
  investor_wallet: string
  units: number
  amount_paid: string
  nft_token_ids: string[]
  tx_hash: string
  timestamp: string
}

export async function subscribeToBond(
  bondId: string,
  data: BondSubscription
): Promise<ApiResponse<SubscriptionResponse>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/bonds/${bondId}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to subscribe to bond' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

// ============================================================================
// REDEMPTION APIs
// ============================================================================

export interface BondRedemption {
  investor_wallet: string
  nft_token_id: string
  destination_currency: 'USDC' | 'EURC' | 'USYC' | 'JPYC' | 'BRLA'
}

export interface RedemptionResponse {
  redemption_id: string
  bond_id: string
  investor_wallet: string
  principal_redeemed: string
  final_coupon: string
  total_payout: string
  tx_hash: string
  timestamp: string
}

export async function redeemBond(
  bondId: string,
  data: BondRedemption
): Promise<ApiResponse<RedemptionResponse>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/bonds/${bondId}/redeem`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to redeem bond' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

// ============================================================================
// POSITION APIs
// ============================================================================

export interface Position {
  type: 'bond' | 'deposit' | 'loan'
  id: string
  wallet: string
  details: any
}

export interface PositionsResponse {
  wallet: string
  bonds: any[]
  deposits: any[]
  loans: any[]
  total_value_usd: string
}

export async function getPositions(wallet: string): Promise<ApiResponse<PositionsResponse>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/positions/${wallet}`)

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to fetch positions' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

// ============================================================================
// ANALYTICS APIs
// ============================================================================

export interface PlatformStats {
  total_bonds_issued: number
  total_capital_raised_usd: string
  active_bonds: number
  total_investors: number
  avg_coupon_rate_bps: number
  total_coupons_paid_usd: string
  tvl_pools_usd: string
  total_loans_outstanding_usd: string
}

export async function getPlatformStats(): Promise<ApiResponse<PlatformStats>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/stats`)

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to fetch stats' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

// ============================================================================
// LENDING POOL APIs
// ============================================================================

export interface PoolInfo {
  currency: string
  symbol: string
  total_deposits: string
  total_borrows: string
  utilization_rate_bps: number
  base_apy_bps: number
  borrow_apy_bps: number
}

export interface PoolsResponse {
  pools: PoolInfo[]
  total_tvl_usd: string
}

export async function getPools(): Promise<ApiResponse<PoolsResponse>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/pools`)

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to fetch pools' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

export interface DepositRequest {
  wallet: string
  currency: 'USDC' | 'EURC' | 'USYC' | 'JPYC' | 'BRLA'
  amount: string
}

export interface DepositResponse {
  position_id: string
  wallet: string
  currency: string
  amount: string
  apy_bps: number
  tx_hash: string
  timestamp: string
}

export async function deposit(data: DepositRequest): Promise<ApiResponse<DepositResponse>> {
  try {
    const response = await fetch(`${API_BASE_URL}/yield/deposit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'Failed to deposit' }
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: 'Network error' }
  }
}

