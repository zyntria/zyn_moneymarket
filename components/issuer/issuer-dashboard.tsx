'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { TrendingUp, Users, DollarSign, Coins } from 'lucide-react'
import { BondDetailIssuer } from './bond-detail-issuer'

interface Bond {
  id: string
  name: string
  series: string
  currency: 'USDC' | 'EURC'
  apy: number
  tenor: number
  unitsOffered: number
  unitsSubscribed: number
  status: 'Listed' | 'Matured' | 'Closed'
  principalPerUnit: number
}

const mockBonds: Bond[] = [
  {
    id: 'BOND-001',
    name: 'Corporate Note',
    series: 'Series A',
    currency: 'USDC',
    apy: 5.5,
    tenor: 7,
    unitsOffered: 10000,
    unitsSubscribed: 7500,
    status: 'Listed',
    principalPerUnit: 1
  },
  {
    id: 'BOND-002',
    name: 'Treasury Bill',
    series: 'Series B',
    currency: 'EURC',
    apy: 4.2,
    tenor: 14,
    unitsOffered: 5000,
    unitsSubscribed: 5000,
    status: 'Listed',
    principalPerUnit: 1
  },
  {
    id: 'BOND-003',
    name: 'Short-term Note',
    series: 'Series C',
    currency: 'USDC',
    apy: 6.0,
    tenor: 30,
    unitsOffered: 8000,
    unitsSubscribed: 8000,
    status: 'Matured',
    principalPerUnit: 1
  }
]

interface IssuerDashboardProps {
  onRegisterClick?: () => void
}

export function IssuerDashboard({ onRegisterClick }: IssuerDashboardProps) {
  const [selectedBond, setSelectedBond] = useState<Bond | null>(null)
  const [bonds, setBonds] = useState<Bond[]>(mockBonds)
  const [stats, setStats] = useState<any>(null)
  const [issuerInfo, setIssuerInfo] = useState<any>(null)
  const [isRegistered, setIsRegistered] = useState<boolean | null>(null)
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

  // Fetch issuer's info, bonds, and stats from Railway API
  useEffect(() => {
    const fetchData = async () => {
      if (!address) {
        setLoading(false)
        return
      }

      try {
        const API_BASE_URL = getAPIBaseURL()
        console.log(`[Issuer Dashboard] Fetching data for wallet: ${address}`)
        
        // 1. Fetch issuer info first
        let fetchedIssuerInfo: any = null
        let issuerRegistered = false
        
        try {
          const issuerResponse = await fetch(`${API_BASE_URL}/yield/issuer/${address}`)
          if (issuerResponse.ok) {
            fetchedIssuerInfo = await issuerResponse.json()
            issuerRegistered = true
            setIssuerInfo(fetchedIssuerInfo)
            setIsRegistered(true)
            console.log(`✅ Issuer found: ${fetchedIssuerInfo.legal_name}`)
            
            // Use issuer stats if available
            if (fetchedIssuerInfo.bonds_issued !== undefined) {
              setStats((prev: any) => ({
                ...prev,
                bonds_issued: fetchedIssuerInfo.bonds_issued,
                total_capital_raised: fetchedIssuerInfo.total_capital_raised,
              }))
            }
          } else if (issuerResponse.status === 404) {
            // 404 is expected if issuer is not registered - this is normal
            issuerRegistered = false
            setIsRegistered(false)
            console.log('[Issuer Dashboard] Issuer not registered (this is normal if not yet registered)')
          } else {
            console.warn(`[Issuer Dashboard] Unexpected status ${issuerResponse.status} from issuer endpoint`)
            setIsRegistered(null)
          }
        } catch (error: any) {
          // Only log errors that aren't network-related (404 is handled above)
          if (!error.message?.includes('fetch')) {
            console.warn('[Issuer Dashboard] Could not fetch issuer info:', error.message)
          }
          setIsRegistered(null)
        }
        
        // 2. Fetch bonds (filter by issuer_wallet if we know it, otherwise show all)
        let bondsUrl = `${API_BASE_URL}/yield/bonds?status=listed&limit=50`
        if (fetchedIssuerInfo?.issuer_id) {
          bondsUrl += `&issuer_id=${fetchedIssuerInfo.issuer_id}`
        }
        
        const bondsResponse = await fetch(bondsUrl)
        const bondsData = await bondsResponse.json()

        if (bondsData.bonds && bondsData.bonds.length > 0) {
          // Filter bonds by issuer_wallet if issuer is registered
          let filteredBonds = bondsData.bonds
          if (issuerRegistered && fetchedIssuerInfo?.issuer_wallet) {
            filteredBonds = bondsData.bonds.filter((b: any) => 
              b.issuer_wallet?.toLowerCase() === address.toLowerCase()
            )
          }
          
          const apiBonds: Bond[] = filteredBonds.map((b: any) => ({
            id: b.bond_id,
            name: b.series_name,
            series: b.series_name,
            currency: b.currency as 'USDC' | 'EURC',
            apy: (b.coupon_rate_bps || 0) / 100,
            tenor: b.tenor_days || 0,
            unitsOffered: b.units_offered || 0,
            unitsSubscribed: b.units_subscribed || 0,
            status: b.status === 'listed' ? 'Listed' : b.status === 'matured' ? 'Matured' : 'Closed',
            principalPerUnit: parseFloat(b.principal_per_unit || '1')
          }))
          setBonds(apiBonds)
          console.log(`✅ Loaded ${apiBonds.length} bonds from Railway API`)
        } else {
          setBonds(mockBonds)
        }

        // 3. Fetch platform stats (fallback if issuer stats not available)
        if (!fetchedIssuerInfo || !fetchedIssuerInfo.total_capital_raised) {
          const statsResponse = await fetch(`${API_BASE_URL}/yield/stats`)
          const statsData = await statsResponse.json()
          if (statsData && !statsData.error) {
            setStats(statsData)
            console.log('✅ Loaded platform stats from Railway API')
          }
        }
      } catch (error) {
        console.error('Error fetching issuer data:', error)
        setBonds(mockBonds)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [address])

  // Calculate metrics - use issuer info if available, otherwise calculate from bonds
  const totalRaised = issuerInfo?.total_capital_raised 
    ? parseFloat(issuerInfo.total_capital_raised) 
    : bonds.reduce((sum, bond) => sum + (bond.unitsSubscribed * bond.principalPerUnit), 0)
  
  const activeBonds = bonds.filter(b => b.status === 'Listed').length
  const bondsIssued = issuerInfo?.bonds_issued ?? bonds.length
  const totalInvestors = stats?.total_investors || 247 // From API or mock
  const couponsPaid = stats?.coupons_paid || 12450 // From API or mock

  if (selectedBond) {
    return <BondDetailIssuer bond={selectedBond} onBack={() => setSelectedBond(null)} />
  }

  return (
    <div className="space-y-8">
      {/* Issuer Status Banner - Only show if wallet is connected but not registered */}
      {address && isRegistered === false && (
        <Card className="glass-card border-primary/30 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold mb-1">Issuer Registration Required</h3>
                <p className="text-sm text-muted-foreground">
                  Register your wallet as an issuer to start creating bonds.
                </p>
              </div>
              <Button onClick={() => {
                // Switch to the "Issue New Bond" tab where registration form is
                if (onRegisterClick) {
                  onRegisterClick()
                } else {
                  // Fallback: try to find and click the tab trigger
                  const issueTab = document.querySelector('[value="issue"]')
                  if (issueTab instanceof HTMLElement) {
                    issueTab.click()
                  }
                }
              }}>
                Register Now
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {issuerInfo && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Issuer Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs mb-1">Legal Name</p>
                <p className="font-semibold">{issuerInfo.legal_name}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs mb-1">Jurisdiction</p>
                <p className="font-semibold">{issuerInfo.jurisdiction}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs mb-1">Status</p>
                <Badge variant={issuerInfo.status === 'verified' ? 'default' : 'secondary'}>
                  {issuerInfo.status}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Raised</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">${totalRaised.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">USDC & EURC</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Bonds Issued</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <Coins className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{bondsIssued}</p>
                <p className="text-xs text-muted-foreground">{activeBonds} currently active</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Investors</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{totalInvestors}</p>
                <p className="text-xs text-muted-foreground">Unique wallets</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Coupons Paid</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">${couponsPaid.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Total distributed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bonds Table */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Bond Issuances</CardTitle>
          <CardDescription>Track and manage all your issued bonds</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {bonds.map((bond) => (
              <div
                key={bond.id}
                className="flex items-center gap-4 p-4 rounded-lg border border-border/50 hover:border-primary/50 hover:bg-secondary/30 transition-all cursor-pointer"
                onClick={() => setSelectedBond(bond)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-sm">{bond.name}</h3>
                    <span className="text-xs text-muted-foreground">· {bond.series}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Badge variant="outline" className="text-xs px-1.5 py-0">
                        {bond.currency}
                      </Badge>
                    </span>
                    <span className="tabular-nums">{bond.apy}% APY</span>
                    <span>{bond.tenor} days</span>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right min-w-[140px]">
                    <p className="text-xs text-muted-foreground mb-1">Subscription</p>
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={(bond.unitsSubscribed / bond.unitsOffered) * 100} 
                        className="w-20 h-1.5"
                      />
                      <span className="text-xs font-medium tabular-nums">
                        {((bond.unitsSubscribed / bond.unitsOffered) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  <div className="text-right min-w-[100px]">
                    <p className="text-xs text-muted-foreground mb-1">Amount</p>
                    <p className="text-sm font-semibold tabular-nums">
                      ${(bond.unitsSubscribed * bond.principalPerUnit).toLocaleString()}
                    </p>
                  </div>

                  <Badge 
                    variant={bond.status === 'Listed' ? 'default' : 'secondary'}
                    className={bond.status === 'Listed' ? 'bg-primary/20 text-primary border-primary/30' : ''}
                  >
                    {bond.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
