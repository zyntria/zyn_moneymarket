'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Filter, Search, TrendingUp, Clock, Shield, Loader2 } from 'lucide-react'
import { BondDetailInvestor } from './bond-detail-investor'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { listBonds, type Bond as ApiBond } from '@/lib/api'

interface Bond {
  id: string
  name: string
  series: string
  issuer: string
  issuer_wallet?: string // Issuer's wallet address for payments
  issuerVerified: boolean
  currency: 'USDC' | 'EURC'
  apy: number
  tenor: number
  unitsOffered: number
  unitsSubscribed: number
  status: 'Listed' | 'Matured' | 'Closed'
  principalPerUnit: number
  minInvest: number
}

const mockBonds: Bond[] = [
  {
    id: 'BOND-001',
    name: 'Corporate Note',
    series: 'Series A',
    issuer: 'TechCorp Inc.',
    issuerVerified: true,
    currency: 'USDC',
    apy: 5.5,
    tenor: 7,
    unitsOffered: 10000,
    unitsSubscribed: 7500,
    status: 'Listed',
    principalPerUnit: 1,
    minInvest: 1
  },
  {
    id: 'BOND-002',
    name: 'Treasury Bill',
    series: 'Series B',
    issuer: 'FinanceDAO',
    issuerVerified: true,
    currency: 'EURC',
    apy: 4.2,
    tenor: 14,
    unitsOffered: 5000,
    unitsSubscribed: 3200,
    status: 'Listed',
    principalPerUnit: 1,
    minInvest: 1
  },
  {
    id: 'BOND-004',
    name: 'Growth Bond',
    series: 'Series D',
    issuer: 'StartupLabs',
    issuerVerified: true,
    currency: 'USDC',
    apy: 7.8,
    tenor: 30,
    unitsOffered: 15000,
    unitsSubscribed: 4500,
    status: 'Listed',
    principalPerUnit: 1,
    minInvest: 1
  },
  {
    id: 'BOND-005',
    name: 'Stable Yield',
    series: 'Series E',
    issuer: 'Capital Partners',
    issuerVerified: true,
    currency: 'USDC',
    apy: 4.5,
    tenor: 7,
    unitsOffered: 20000,
    unitsSubscribed: 12000,
    status: 'Listed',
    principalPerUnit: 1,
    minInvest: 1
  },
  {
    id: 'BOND-006',
    name: 'Premium Note',
    series: 'Series F',
    issuer: 'Institutional Trust',
    issuerVerified: true,
    currency: 'EURC',
    apy: 6.3,
    tenor: 14,
    unitsOffered: 8000,
    unitsSubscribed: 5600,
    status: 'Listed',
    principalPerUnit: 1,
    minInvest: 1
  },
]

export function Marketplace() {
  const [selectedBond, setSelectedBond] = useState<Bond | null>(null)
  const [currencyFilter, setCurrencyFilter] = useState<string>('all')
  const [tenorFilter, setTenorFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [bonds, setBonds] = useState<Bond[]>(mockBonds)
  const [loading, setLoading] = useState(true)

  // Helper to get API base URL
  const getAPIBaseURL = () => {
    if (typeof window !== 'undefined') {
      const isLocalhost = window.location.hostname === 'localhost' || 
                         window.location.hostname === '127.0.0.1'
      if (isLocalhost) {
        return 'http://localhost:4000/v1'
      }
    }
    return process.env.NEXT_PUBLIC_API_BASE_URL || 
           process.env.NEXT_PUBLIC_API_URL || 
           'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1'
  }

  // Fetch bonds from Railway API (bonds database)
  useEffect(() => {
    const fetchBonds = async () => {
      try {
        const API_BASE_URL = getAPIBaseURL()
        const response = await fetch(`${API_BASE_URL}/yield/bonds?status=listed&limit=50`)
        const data = await response.json()
        
        // API returns { items: [], page_size, total } format
        const bondsArray = data.items || data.bonds || []
        
        if (bondsArray.length > 0) {
          // Map database bonds to UI format
          const dbBonds: Bond[] = bondsArray.map((b: any) => ({
            id: b.bond_id,
            name: b.series_name || 'Unnamed Bond',
            series: b.series_name || '',
            issuer: b.issuer_name || 'Unknown Issuer',
            issuer_wallet: b.issuer_wallet, // Wallet address for payments
            issuerVerified: true,
            currency: b.currency as 'USDC' | 'EURC',
            apy: parseFloat(b.apy || (b.coupon_rate_bps ? (b.coupon_rate_bps / 100).toString() : '0')),
            tenor: b.tenor_days || 0,
            unitsOffered: b.units_offered || 0,
            unitsSubscribed: b.units_subscribed || 0,
            status: (b.status === 'listed' ? 'Listed' : b.status === 'matured' ? 'Matured' : 'Closed') as 'Listed' | 'Matured' | 'Closed',
            principalPerUnit: parseFloat(b.principal_per_unit || '1'),
            minInvest: 1
          }))
          setBonds(dbBonds)
          console.log(`✅ Loaded ${dbBonds.length} bonds from Railway API`)
        } else {
          // Fallback to mock data
          setBonds(mockBonds)
          console.log('Using mock bonds (no database bonds found)')
        }
      } catch (error) {
        console.error('Error fetching bonds:', error)
        setBonds(mockBonds)
      } finally {
        setLoading(false)
      }
    }
    fetchBonds()
  }, [])

  if (selectedBond) {
    return <BondDetailInvestor bond={selectedBond} onBack={() => setSelectedBond(null)} />
  }

  const filteredBonds = bonds.filter(bond => {
    if (currencyFilter !== 'all' && bond.currency !== currencyFilter) return false
    if (tenorFilter !== 'all' && bond.tenor.toString() !== tenorFilter) return false
    if (searchQuery && !bond.name.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !bond.issuer.toLowerCase().includes(searchQuery.toLowerCase())) return false
    return true
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-heading font-bold text-balance">Bond Marketplace</h1>
        <p className="text-muted-foreground mt-1">
          Discover and invest in institutional-grade bonds on ARC Network
        </p>
      </div>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="search" className="text-xs text-muted-foreground">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search bonds or issuers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="currency" className="text-xs text-muted-foreground">Currency</Label>
              <Select value={currencyFilter} onValueChange={setCurrencyFilter}>
                <SelectTrigger id="currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Currencies</SelectItem>
                  <SelectItem value="USDC">USDC</SelectItem>
                  <SelectItem value="EURC">EURC</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tenor" className="text-xs text-muted-foreground">Tenor</Label>
              <Select value={tenorFilter} onValueChange={setTenorFilter}>
                <SelectTrigger id="tenor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tenors</SelectItem>
                  <SelectItem value="7">7 days</SelectItem>
                  <SelectItem value="14">14 days</SelectItem>
                  <SelectItem value="30">30 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bond Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Loading bonds...</span>
        </div>
      ) : filteredBonds.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No bonds found matching your filters.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBonds.map((bond) => (
          <Card 
            key={bond.id} 
            className="glass-card hover:border-primary/50 transition-all cursor-pointer group"
            onClick={() => setSelectedBond(bond)}
          >
            <CardHeader>
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <CardTitle className="text-lg mb-1 group-hover:text-primary transition-colors">
                    {bond.name}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{bond.issuer}</span>
                    {bond.issuerVerified && (
                      <Badge variant="outline" className="text-xs px-1.5 py-0 bg-primary/10 text-primary border-primary/30">
                        <Shield className="w-2.5 h-2.5 mr-1" />
                        Verified
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span className="text-xs">APY</span>
                  </div>
                  <p className="text-2xl font-bold text-primary tabular-nums">{bond.apy}%</p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs">Tenor</span>
                  </div>
                  <p className="text-2xl font-bold tabular-nums">{bond.tenor} <span className="text-sm font-normal text-muted-foreground">days</span></p>
                </div>
              </div>

              {/* Currency & Min Invest */}
              <div className="flex items-center justify-between pt-3 border-t border-border/50">
                <Badge variant="outline" className="text-xs">{bond.currency}</Badge>
                <span className="text-xs text-muted-foreground">
                  Min: {bond.minInvest} {bond.currency}
                </span>
              </div>

              {/* Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Subscribed</span>
                  <span className="font-medium tabular-nums">
                    {((bond.unitsSubscribed / bond.unitsOffered) * 100).toFixed(0)}%
                  </span>
                </div>
                <Progress 
                  value={(bond.unitsSubscribed / bond.unitsOffered) * 100} 
                  className="h-1.5"
                />
              </div>

              {/* CTA */}
              <Button className="w-full group-hover:glow-primary" variant="outline">
                View & Subscribe
              </Button>
            </CardContent>
          </Card>
        ))}
        </div>
      )}
    </div>
  )
}
