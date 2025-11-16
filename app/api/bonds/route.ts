import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

// Mark this route as dynamic to prevent static generation
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status') || 'listed'
    const currency = searchParams.get('currency')
    const issuer_id = searchParams.get('issuer_id')
    const limit = parseInt(searchParams.get('limit') || '50')

    // Build query with filters
    let sql = `
      SELECT 
        b.*,
        i.legal_name as issuer_name
      FROM bonds b
      LEFT JOIN issuers i ON b.issuer_id = i.issuer_id
      WHERE b.status = $1
    `
    const params: any[] = [status]
    let paramIndex = 2

    if (currency) {
      sql += ` AND b.currency = $${paramIndex}`
      params.push(currency)
      paramIndex++
    }

    if (issuer_id) {
      sql += ` AND b.issuer_id = $${paramIndex}`
      params.push(issuer_id)
      paramIndex++
    }

    sql += ` ORDER BY b.created_at DESC LIMIT $${paramIndex}`
    params.push(limit)

    const result = await query(sql, params)

    return NextResponse.json({
      success: true,
      data: {
        bonds: result.rows,
        total: result.rowCount || 0,
        page: 1,
        limit
      }
    })
  } catch (error: any) {
    console.error('Bonds API error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

