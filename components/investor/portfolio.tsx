'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { DollarSign, TrendingUp, Calendar, Package, ArrowRight, Wallet } from 'lucide-react'
import { RedeemDialog } from './redeem-dialog'
import { PositionDetailDialog } from './position-detail-dialog'

interface Position {
  bondId: string
  bondName: string
  series: string
  issuer: string
  nftId: string
  units: number
  principal: number
  currency: 'USDC' | 'EURC'
  apy: number
  status: 'Active' | 'Redeemable'
  investedDate: string
  maturityDate: string
}

interface HistoryItem {
  id: string
  type: 'subscription' | 'coupon' | 'redemption'
  bondName: string
  amount: number
  currency: string
  date: string
  txHash: string
}

const mockPositions: Position[] = [
  {
    bondId: 'BOND-001',
    bondName: 'Corporate Note',
    series: 'Series A',
    issuer: 'TechCorp Inc.',
    nftId: 'NFT-7F2A9C',
    units: 500,
    principal: 500,
    currency: 'USDC',
    apy: 5.5,
    status: 'Active',
    investedDate: '2024-01-15',
    maturityDate: '2024-01-22'
  },
  {
    bondId: 'BOND-004',
    bondName: 'Growth Bond',
    series: 'Series D',
    issuer: 'StartupLabs',
    nftId: 'NFT-3E8B1D',
    units: 250,
    principal: 250,
    currency: 'USDC',
    apy: 7.8,
    status: 'Redeemable',
    investedDate: '2023-12-20',
    maturityDate: '2024-01-19'
  }
]

const mockHistory: HistoryItem[] = [
  {
    id: '1',
    type: 'subscription',
    bondName: 'Corporate Note · Series A',
    amount: 500,
    currency: 'USDC',
    date: '2024-01-15',
    txHash: '0x7d8f9a2b...'
  },
  {
    id: '2',
    type: 'coupon',
    bondName: 'Growth Bond · Series D',
    amount: 4.87,
    currency: 'USDC',
    date: '2024-01-19',
    txHash: '0x9c3e7a1f...'
  },
  {
    id: '3',
    type: 'redemption',
    bondName: 'Short-term Note · Series C',
    amount: 750,
    currency: 'USDC',
    date: '2024-01-10',
    txHash: '0x5a2b8c4e...'
  }
]

export function Portfolio() {
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null)
  const [selectedPositionForDetail, setSelectedPositionForDetail] = useState<Position | null>(null)
  const [positions, setPositions] = useState<Position[]>(mockPositions)
  const [history, setHistory] = useState<HistoryItem[]>(mockHistory)
  const [loading, setLoading] = useState(true)
  const { address } = useAccount()

  // Auto-detect API URL helper
  const getAPIBaseURL = () => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname
      const isLocalhost = hostname === 'localhost' || 
                         hostname === '127.0.0.1' ||
                         hostname === '[::1]'
      
      if (isLocalhost) {
        return 'http://localhost:4000/v1'
      }
    }
    
    if (process.env.NEXT_PUBLIC_API_BASE_URL) {
      return process.env.NEXT_PUBLIC_API_BASE_URL
    }
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL
    }
    
    return 'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1'
  }

  // Fetch positions from Railway API
  useEffect(() => {
    const fetchPositions = async () => {
      if (!address) {
        setLoading(false)
        return
      }

      try {
        const API_BASE_URL = getAPIBaseURL()
        console.log(`[Portfolio] Fetching positions from: ${API_BASE_URL}/yield/positions/${address}`)
        
        const response = await fetch(`${API_BASE_URL}/yield/positions/${address}`)
        const data = await response.json()
        
        console.log('[Portfolio] Response:', data)

        if (data.positions && data.positions.length > 0) {
          // Map backend API response to UI format
          const apiPositions: Position[] = data.positions.map((p: any) => {
            // Extract NFT ID from nft_token_ids array or nft_id field
            let nftId = ''
            if (Array.isArray(p.nft_token_ids) && p.nft_token_ids.length > 0) {
              nftId = p.nft_token_ids[0]
            } else if (p.nft_id) {
              nftId = p.nft_id
            } else if (p.token_id) {
              nftId = p.token_id
            }
            
            return {
              bondId: p.bond_id,
              bondName: p.series_name || 'Unknown Bond',
              series: p.series_name || '',
              issuer: p.issuer_name || 'Unknown Issuer',
              nftId: nftId,
              units: p.units || 0,
              principal: parseFloat(p.principal || '0'),
              currency: (p.currency || 'USDC') as 'USDC' | 'EURC',
              apy: p.coupon_rate_bps ? p.coupon_rate_bps / 100 : 0,
              status: (p.redeemable || p.status === 'matured') ? 'Redeemable' : 'Active',
              investedDate: p.invested_date || p.subscribed_at || new Date().toISOString(),
              maturityDate: p.maturity_date || new Date().toISOString()
            }
          })
          setPositions(apiPositions)
          console.log(`✅ Loaded ${apiPositions.length} positions from database`)
        } else {
          // Use mock data if no positions (for demo purposes)
          setPositions(mockPositions)
          console.log('No positions found in database, using mock data for demo')
        }
      } catch (error) {
        console.error('Error fetching positions:', error)
        // Fallback to mock data
        setPositions(mockPositions)
        console.log('API error, using mock data')
      } finally {
        setLoading(false)
      }
    }

    fetchPositions()
  }, [address])

  // Fetch transaction history from Railway API
  useEffect(() => {
    const fetchHistory = async () => {
      if (!address) {
        return
      }

      try {
        const API_BASE_URL = getAPIBaseURL()
        console.log(`[Portfolio] Fetching history from: ${API_BASE_URL}/yield/positions/${address}/history`)
        
        const response = await fetch(`${API_BASE_URL}/yield/positions/${address}/history`)
        const data = await response.json()
        
        console.log('[Portfolio] History Response:', data)

        if (data.transactions && data.transactions.length > 0) {
          // Normalize transaction type from backend to frontend format
          const normalizeTransactionType = (tx: any): 'subscription' | 'coupon' | 'redemption' => {
            const type = (tx.type || '').toLowerCase()
            if (type.includes('subscription') || type === 'subscription') {
              return 'subscription'
            }
            if (type.includes('coupon') || type === 'coupon') {
              return 'coupon'
            }
            if (type.includes('redemption') || type === 'redemption' || type.includes('redeem')) {
              return 'redemption'
            }
            // Default fallback - check action field if type is not clear
            const action = (tx.action || '').toLowerCase()
            if (action.includes('subscription')) return 'subscription'
            if (action.includes('coupon')) return 'coupon'
            if (action.includes('redemption') || action.includes('redeem')) return 'redemption'
            // Default to subscription if we can't determine
            return 'subscription'
          }

          // Map backend API response to UI format
          const apiHistory: HistoryItem[] = data.transactions.map((tx: any) => ({
            id: tx.tx_hash || tx.id || `tx-${tx.timestamp}-${tx.type}`,
            type: normalizeTransactionType(tx),
            bondName: tx.bond_name || `${tx.bond_id || 'Unknown'} · ${tx.bond_id || ''}`,
            amount: parseFloat(tx.amount || '0'),
            currency: tx.currency || 'USDC',
            date: tx.timestamp || tx.date || new Date().toISOString(),
            txHash: tx.tx_hash || tx.txHash || '',
          }))
          
          // Sort by date (newest first)
          apiHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          
          setHistory(apiHistory)
          console.log(`✅ Loaded ${apiHistory.length} transactions from database`)
        } else {
          // Use empty array if no history
          setHistory([])
          console.log('No transaction history found in database')
        }
      } catch (error) {
        console.error('Error fetching transaction history:', error)
        // Fallback to mock data for demo
        setHistory(mockHistory)
        console.log('API error, using mock history data')
      }
    }

    fetchHistory()
  }, [address])

  const totalPrincipal = positions.reduce((sum, pos) => sum + pos.principal, 0)
  const realizedYield = history
    .filter(h => h.type === 'coupon')
    .reduce((sum, h) => sum + h.amount, 0)
  const nextCouponPosition = positions.find(p => p.status === 'Active')
  const daysUntilNextCoupon = nextCouponPosition ? 
    Math.ceil((new Date(nextCouponPosition.maturityDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-heading font-bold text-balance">Portfolio</h1>
        <p className="text-muted-foreground mt-1">
          Manage your bond positions and track performance
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Principal</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">${totalPrincipal.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Across {positions.length} positions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Realized Yield</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">${realizedYield.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Coupons received</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Next Coupon</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{daysUntilNextCoupon}</p>
                <p className="text-xs text-muted-foreground">days remaining</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="positions" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="positions">Open Positions</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="positions" className="space-y-4 mt-6">
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <Card key={i} className="glass-card">
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <Skeleton className="h-6 w-2/3" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-20 w-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : positions.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <Wallet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-1">No Active Positions</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {address ? 'Start building your bond portfolio' : 'Connect your wallet to view positions'}
                </p>
                <Button>
                  Browse Marketplace
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          ) : (
            positions.map((position) => (
              <Card 
                key={position.nftId} 
                className="glass-card hover:border-primary/50 transition-all"
              >
                <CardContent className="pt-6">
                  <div className="flex items-start gap-6">
                    {/* Left - Bond Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">{position.bondName}</h3>
                        <Badge variant="outline" className="text-xs">{position.series}</Badge>
                        <Badge 
                          className={position.status === 'Redeemable' ? 'bg-primary/20 text-primary border-primary/30' : ''}
                        >
                          {position.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{position.issuer}</p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">Units</p>
                          <p className="font-semibold tabular-nums">{position.units}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">Principal</p>
                          <p className="font-semibold tabular-nums">${position.principal} {position.currency}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">APY</p>
                          <p className="font-semibold tabular-nums text-primary">{position.apy}%</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs mb-1">Maturity</p>
                          <p className="font-semibold">{new Date(position.maturityDate).toLocaleDateString()}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border/50">
                        <div className="flex items-center gap-2 text-xs">
                          <Package className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-muted-foreground">NFT:</span>
                          <span className="font-mono font-semibold">{position.nftId}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right - Actions */}
                    <div className="flex flex-col gap-2">
                      {position.status === 'Redeemable' ? (
                        <Button 
                          className="glow-primary"
                          onClick={() => setSelectedPosition(position)}
                        >
                          Redeem
                        </Button>
                      ) : (
                        <Button 
                          variant="outline"
                          onClick={() => setSelectedPositionForDetail(position)}
                        >
                          View Position
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-3 mt-6">
          {mockHistory.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No transaction history</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="glass-card">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {history.map((item) => (
                    <HistoryRow key={item.id} item={item} />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {selectedPosition && (
        <RedeemDialog
          open={!!selectedPosition}
          onOpenChange={(open) => !open && setSelectedPosition(null)}
          position={selectedPosition}
        />
      )}

      {selectedPositionForDetail && (
        <PositionDetailDialog
          open={!!selectedPositionForDetail}
          onOpenChange={(open) => !open && setSelectedPositionForDetail(null)}
          position={selectedPositionForDetail}
        />
      )}
    </div>
  )
}

function HistoryRow({ item }: { item: HistoryItem }) {
  const getTypeConfig = () => {
    switch (item.type) {
      case 'subscription':
        return {
          label: 'Subscribed',
          icon: <Package className="w-4 h-4" />,
          color: 'text-primary'
        }
      case 'coupon':
        return {
          label: 'Coupon Received',
          icon: <TrendingUp className="w-4 h-4" />,
          color: 'text-primary'
        }
      case 'redemption':
        return {
          label: 'Redeemed',
          icon: <DollarSign className="w-4 h-4" />,
          color: 'text-foreground'
        }
      default:
        // Fallback for unexpected types
        return {
          label: 'Transaction',
          icon: <Package className="w-4 h-4" />,
          color: 'text-muted-foreground'
        }
    }
  }

  const config = getTypeConfig() || {
    label: 'Transaction',
    icon: <Package className="w-4 h-4" />,
    color: 'text-muted-foreground'
  }

  return (
    <div className="flex items-center gap-4 p-4 rounded-lg hover:bg-secondary/30 transition-colors">
      <div className={`flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 ${config.color}`}>
        {config.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="font-semibold text-sm">{config.label}</p>
          <Badge variant="outline" className="text-xs">{item.currency}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">{item.bondName}</p>
      </div>
      <div className="text-right">
        <p className="font-semibold tabular-nums">${item.amount.toLocaleString()}</p>
        <p className="text-xs text-muted-foreground">{new Date(item.date).toLocaleDateString()}</p>
      </div>
      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
        <a href={`https://arcscan.io/tx/${item.txHash}`} target="_blank" rel="noopener noreferrer">
          <ArrowRight className="w-4 h-4" />
        </a>
      </Button>
    </div>
  )
}
