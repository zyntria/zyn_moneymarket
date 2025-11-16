'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ArrowLeft, Copy, DollarSign, TrendingUp, Clock, Users } from 'lucide-react'
import { PayCouponDialog } from './pay-coupon-dialog'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts'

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

interface BondDetailIssuerProps {
  bond: Bond
  onBack: () => void
}

interface Subscriber {
  subscription_id: string
  investor_wallet: string
  units: number
  amount: string
  nft_token_id: string
  timestamp: string
}

const mockSubscribers = [
  { subscription_id: 'sub_001', investor_wallet: '0xABCD...1234', units: 500, amount: '500', nft_token_id: 'NFT-001', timestamp: '2024-01-15T00:00:00Z' },
  { subscription_id: 'sub_002', investor_wallet: '0xEF12...5678', units: 1000, amount: '1000', nft_token_id: 'NFT-002', timestamp: '2024-01-16T00:00:00Z' },
  { subscription_id: 'sub_003', investor_wallet: '0x9876...ABCD', units: 250, amount: '250', nft_token_id: 'NFT-003', timestamp: '2024-01-17T00:00:00Z' },
  { subscription_id: 'sub_004', investor_wallet: '0x5432...DEF0', units: 750, amount: '750', nft_token_id: 'NFT-004', timestamp: '2024-01-18T00:00:00Z' },
]

const mockChartData = [
  { date: 'Jan 15', subscribed: 500 },
  { date: 'Jan 16', subscribed: 1500 },
  { date: 'Jan 17', subscribed: 1750 },
  { date: 'Jan 18', subscribed: 2500 },
  { date: 'Jan 19', subscribed: 3800 },
  { date: 'Jan 20', subscribed: 5200 },
  { date: 'Jan 21', subscribed: 7500 },
]

export function BondDetailIssuer({ bond, onBack }: BondDetailIssuerProps) {
  const [payCouponOpen, setPayCouponOpen] = useState(false)
  const [subscribers, setSubscribers] = useState<Subscriber[]>(mockSubscribers)
  const [loadingSubscribers, setLoadingSubscribers] = useState(true)

  // Fetch real subscribers from API
  useEffect(() => {
    const fetchSubscribers = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/v1'
        const response = await fetch(`${API_URL}/yield/bonds/${bond.id}/subscriptions`)
        const data = await response.json()
        
        if (data.subscriptions && Array.isArray(data.subscriptions)) {
          setSubscribers(data.subscriptions)
          console.log(`✅ Loaded ${data.subscriptions.length} subscribers for bond ${bond.id}`)
        } else {
          setSubscribers(mockSubscribers)
        }
      } catch (error) {
        console.error('Error fetching subscribers:', error)
        setSubscribers(mockSubscribers)
      } finally {
        setLoadingSubscribers(false)
      }
    }

    fetchSubscribers()
  }, [bond.id])
  
  const subscriptionRate = (bond.unitsSubscribed / bond.unitsOffered) * 100
  const totalAmount = bond.unitsSubscribed * bond.principalPerUnit
  const daysToMaturity = Math.floor(Math.random() * bond.tenor)

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" onClick={onBack} className="mb-2">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Button>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-heading font-bold">{bond.name}</h1>
            <Badge variant="outline" className="text-xs">{bond.series}</Badge>
            <Badge className="bg-primary/20 text-primary border-primary/30">{bond.status}</Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-mono">{bond.id}</span>
            <span>·</span>
            <Badge variant="outline" className="text-xs">{bond.currency}</Badge>
          </div>
        </div>
        <Button onClick={() => setPayCouponOpen(true)} className="glow-primary" size="lg">
          <DollarSign className="w-4 h-4 mr-2" />
          Pay Coupon
        </Button>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Subscribed Amount</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">${totalAmount.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">{bond.currency}</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Subscription Rate</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{subscriptionRate.toFixed(0)}%</p>
            <Progress value={subscriptionRate} className="mt-2 h-1.5" />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Coupon Rate</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{bond.apy}%</p>
            <p className="text-xs text-muted-foreground mt-1">APY</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Time to Maturity</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{daysToMaturity}</p>
            <p className="text-xs text-muted-foreground mt-1">days remaining</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="subscribers">Subscribers</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Subscription Progress</CardTitle>
              <CardDescription>Total units subscribed over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={mockChartData}>
                  <defs>
                    <linearGradient id="colorSubscribed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="oklch(0.62 0.19 195)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="oklch(0.62 0.19 195)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.02 245)" />
                  <XAxis 
                    dataKey="date" 
                    stroke="oklch(0.65 0 0)" 
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="oklch(0.65 0 0)" 
                    fontSize={12}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'oklch(0.14 0.02 245)',
                      border: '1px solid oklch(0.25 0.02 245)',
                      borderRadius: '8px'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="subscribed" 
                    stroke="oklch(0.62 0.19 195)" 
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorSubscribed)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <TimelineItem
                date="Jan 15, 2024"
                title="Bond Issued"
                description={`${bond.unitsOffered.toLocaleString()} units at ${bond.apy}% APY`}
              />
              <TimelineItem
                date="Jan 16, 2024"
                title="First Subscription"
                description="500 units subscribed by 0xABCD...1234"
              />
              <TimelineItem
                date="Jan 21, 2024"
                title="75% Subscribed"
                description="Reached milestone subscription rate"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subscribers" className="space-y-6 mt-6">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Subscriber List</CardTitle>
                <CardDescription>All NFT bond certificate holders</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                Export
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Investor Address</TableHead>
                    <TableHead className="text-right">Units</TableHead>
                    <TableHead className="text-right">Amount ({bond.currency})</TableHead>
                    <TableHead>NFT Token ID</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscribers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No subscriptions yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    subscribers.map((subscriber) => (
                      <TableRow key={subscriber.subscription_id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm">{subscriber.investor_wallet}</span>
                            <Button variant="ghost" size="icon" className="h-6 w-6">
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{subscriber.units.toLocaleString()}</TableCell>
                        <TableCell className="text-right tabular-nums">${parseFloat(subscriber.amount).toLocaleString()}</TableCell>
                        <TableCell className="font-mono text-sm">{subscriber.nft_token_id || 'Pending'}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(subscriber.timestamp).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <PayCouponDialog
        open={payCouponOpen}
        onOpenChange={setPayCouponOpen}
        bond={bond}
        investorCount={mockSubscribers.length}
      />
    </div>
  )
}

function TimelineItem({ date, title, description }: { date: string; title: string; description: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-2 h-2 rounded-full bg-primary" />
        <div className="w-px h-full bg-border mt-2" />
      </div>
      <div className="flex-1 pb-6">
        <p className="text-xs text-muted-foreground mb-1">{date}</p>
        <h4 className="font-semibold text-sm mb-1">{title}</h4>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
