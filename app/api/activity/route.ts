/**
 * GET /api/activity
 * Activity feed endpoint - fetches from backend audit logs
 * Used by activity feed in sidebar
 */

import { NextRequest, NextResponse } from 'next/server'

// Get API URL (same logic as lib/api.ts)
const getAPIBaseURL = () => {
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL
  }
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL
  }
  
  // Default to production
  return 'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1'
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const wallet = searchParams.get('wallet')
    const bond_id = searchParams.get('bond_id')
    const limit = searchParams.get('limit') || '50'
    const offset = searchParams.get('offset') || '0'

    const API_BASE_URL = getAPIBaseURL()

    // Build query params for backend
    const params = new URLSearchParams({
      limit,
      offset,
      type: 'all', // Get all types
    })

    if (wallet) {
      params.append('wallet_address', wallet)
    }

    // Fetch from backend audit logs
    const response = await fetch(`${API_BASE_URL}/audit/logs?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add cache control for real-time feel
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to fetch activity' }))
      return NextResponse.json(
        { error: error.message || 'Failed to fetch activity' },
        { status: response.status }
      )
    }

    const data = await response.json()

    // Filter by bond_id if provided (client-side filter since backend doesn't support it)
    let filteredLogs = data.logs || []
    if (bond_id) {
      filteredLogs = filteredLogs.filter((log: any) => {
        return log.metadata?.bond_id === bond_id || 
               log.action?.toLowerCase().includes(bond_id.toLowerCase())
      })
    }

    // Format for frontend consumption
    const formattedEvents = filteredLogs.map((log: any) => ({
      id: log.id,
      timestamp: log.timestamp,
      type: log.type,
      action: log.action,
      wallet_address: log.wallet_address,
      amount: log.amount,
      currency: log.currency,
      tx_hash: log.tx_hash,
      status: log.status,
      metadata: log.metadata,
      // Human-readable description
      description: formatActivityDescription(log),
    }))

    return NextResponse.json({
      events: formattedEvents,
      total: filteredLogs.length,
      limit: parseInt(limit),
      offset: parseInt(offset),
    })
  } catch (error: any) {
    console.error('[Activity API] Error:', error)
    return NextResponse.json(
      { error: 'Internal server error', message: error.message },
      { status: 500 }
    )
  }
}

/**
 * Format activity log into human-readable description
 */
function formatActivityDescription(log: any): string {
  const action = log.action || ''
  const amount = log.amount ? `${log.amount} ${log.currency || ''}` : ''
  
  if (action.includes('subscription') || action.includes('Bond subscription')) {
    return `Subscribed to bond${amount ? ` with ${amount}` : ''}`
  }
  
  if (action.includes('coupon') || action.includes('Coupon')) {
    return `Received coupon payment${amount ? ` of ${amount}` : ''}`
  }
  
  if (action.includes('redemption') || action.includes('Redeemed')) {
    return `Redeemed bond${amount ? ` for ${amount}` : ''}`
  }
  
  if (action.includes('swap')) {
    return `FX swap${amount ? `: ${amount}` : ''}`
  }
  
  if (action.includes('payout')) {
    return `Payout${amount ? ` of ${amount}` : ''}`
  }
  
  if (action.includes('compliance')) {
    return `Compliance check: ${log.status || 'processed'}`
  }
  
  // Default
  return action || 'Activity event'
}

