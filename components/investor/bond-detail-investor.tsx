'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Shield, TrendingUp, Clock, DollarSign, FileText, Sparkles } from 'lucide-react'
import { SubscribeDialog } from './subscribe-dialog'

interface Bond {
  id: string
  name: string
  series: string
  issuer: string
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

interface BondDetailInvestorProps {
  bond: Bond
  onBack: () => void
}

export function BondDetailInvestor({ bond, onBack }: BondDetailInvestorProps) {
  const [subscribeDialogOpen, setSubscribeDialogOpen] = useState(false)
  const [investAmount, setInvestAmount] = useState(5)

  const maturityDate = new Date(Date.now() + bond.tenor * 24 * 60 * 60 * 1000)
  const expectedCoupon = (investAmount * bond.apy / 100).toFixed(4)

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <Button variant="ghost" onClick={onBack} className="mb-2">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Marketplace
      </Button>

      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-heading font-bold">{bond.name}</h1>
              <Badge variant="outline" className="text-xs">{bond.series}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg text-muted-foreground">{bond.issuer}</span>
              {bond.issuerVerified && (
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
                  <Shield className="w-3 h-3 mr-1" />
                  Verified Issuer
                </Badge>
              )}
            </div>
          </div>
        </div>
        <p className="text-muted-foreground">
          {bond.tenor}-day {bond.currency} note offering institutional-grade returns on ARC Network
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Key Terms */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Bond Terms</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Badge variant="outline" className="text-xs">{bond.currency}</Badge>
                      <span>Currency</span>
                    </div>
                    <p className="text-lg font-semibold">{bond.currency}</p>
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <TrendingUp className="w-4 h-4" />
                      <span>Coupon Rate</span>
                    </div>
                    <p className="text-lg font-semibold tabular-nums">{bond.apy}% APY</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <DollarSign className="w-4 h-4" />
                      <span>Principal per Unit</span>
                    </div>
                    <p className="text-lg font-semibold tabular-nums">${bond.principalPerUnit} {bond.currency}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Clock className="w-4 h-4" />
                      <span>Tenor</span>
                    </div>
                    <p className="text-lg font-semibold">{bond.tenor} days</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Clock className="w-4 h-4" />
                      <span>Maturity Date</span>
                    </div>
                    <p className="text-lg font-semibold">{maturityDate.toLocaleDateString()}</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <DollarSign className="w-4 h-4" />
                      <span>Minimum Investment</span>
                    </div>
                    <p className="text-lg font-semibold tabular-nums">{bond.minInvest} {bond.currency}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Investment Calculator */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Investment Calculator</CardTitle>
              <CardDescription>Estimate your returns</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Investment Amount ({bond.currency})</Label>
                <Input
                  id="amount"
                  type="number"
                  value={investAmount}
                  onChange={(e) => setInvestAmount(parseFloat(e.target.value) || 0)}
                  min={bond.minInvest}
                  className="text-lg tabular-nums"
                />
              </div>

              <Separator />

              <div className="space-y-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Principal</span>
                  <span className="font-semibold tabular-nums">${investAmount.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Expected Coupon ({bond.apy}% APY)</span>
                  <span className="font-semibold tabular-nums text-primary">${expectedCoupon}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total at Maturity</span>
                  <span className="text-lg font-bold tabular-nums">${(investAmount + parseFloat(expectedCoupon)).toFixed(2)}</span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                * Estimated returns based on holding the bond until maturity on {maturityDate.toLocaleDateString()}
              </p>
            </CardContent>
          </Card>

          {/* Description */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>About this Bond</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                This {bond.tenor}-day {bond.currency} note is issued by {bond.issuer}, a verified issuer on the ARC Network. 
                The bond offers a competitive {bond.apy}% annual percentage yield with principal and coupon payments 
                secured through smart contract escrow on the ARC blockchain.
              </p>
              
              <p className="text-sm text-muted-foreground leading-relaxed">
                Upon subscription, you will receive an NFT bond certificate representing your ownership. 
                Coupon payments will be distributed automatically to NFT holders at maturity, and you can 
                redeem your principal by burning the NFT certificate.
              </p>

              <Button variant="outline" size="sm" className="gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                Ask AI to explain this bond
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - CTA */}
        <div className="space-y-4">
          <Card className="glass-card sticky top-24">
            <CardHeader>
              <CardTitle className="text-lg">Subscribe to Bond</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 p-4 rounded-lg bg-muted/30">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">APY</span>
                  <span className="font-bold text-primary tabular-nums">{bond.apy}%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Tenor</span>
                  <span className="font-semibold">{bond.tenor} days</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Min. Investment</span>
                  <span className="font-semibold tabular-nums">{bond.minInvest} {bond.currency}</span>
                </div>
              </div>

              <Button 
                className="w-full glow-primary" 
                size="lg"
                onClick={() => setSubscribeDialogOpen(true)}
              >
                Subscribe on ARC
              </Button>

              <Button 
                variant="outline" 
                className="w-full" 
                size="lg"
                disabled
              >
                Invest from another chain
              </Button>

              <p className="text-xs text-muted-foreground text-center leading-relaxed">
                Transactions are secured on ARC Network with sub-second finality
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <SubscribeDialog
        open={subscribeDialogOpen}
        onOpenChange={setSubscribeDialogOpen}
        bond={bond}
      />
    </div>
  )
}
