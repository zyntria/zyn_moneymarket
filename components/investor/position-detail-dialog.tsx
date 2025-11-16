'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Package, 
  ExternalLink, 
  TrendingUp, 
  Calendar, 
  DollarSign, 
  Clock,
  FileText,
  Image as ImageIcon,
  Copy,
  CheckCircle2
} from 'lucide-react'
import { toast } from 'sonner'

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

interface PositionDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  position: Position
}

interface Transaction {
  id: string
  type: 'subscription' | 'coupon' | 'redemption'
  amount: number
  currency: string
  date: string
  txHash: string
}

export function PositionDetailDialog({ open, onOpenChange, position }: PositionDetailDialogProps) {
  const { address } = useAccount()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)
  const [nftImageUrl, setNftImageUrl] = useState<string | null>(null)

  // Fetch transaction history for this position
  useEffect(() => {
    if (!open || !address || !position.bondId) return

    const fetchHistory = async () => {
      setLoading(true)
      try {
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

        const API_BASE_URL = getAPIBaseURL()

        // Fetch position history
        const historyResponse = await fetch(
          `${API_BASE_URL}/yield/positions/${address}/history`
        )
        const historyData = await historyResponse.json()

        // Filter transactions for this bond
        const bondTransactions = (historyData.history || []).filter(
          (tx: any) => tx.bond_id === position.bondId
        )

        setTransactions(
          bondTransactions.map((tx: any) => ({
            id: tx.id || tx.tx_hash,
            type: tx.type || 'subscription',
            amount: parseFloat(tx.amount || '0'),
            currency: tx.currency || position.currency,
            date: tx.timestamp || tx.date || new Date().toISOString(),
            txHash: tx.tx_hash || '',
          }))
        )

        // Try to fetch NFT image
        try {
          const nftResponse = await fetch(
            `${API_BASE_URL}/nft/bonds/${position.bondId}/image`
          )
          if (nftResponse.ok) {
            // If redirect, follow it
            if (nftResponse.redirected) {
              setNftImageUrl(nftResponse.url)
            } else {
              const blob = await nftResponse.blob()
              setNftImageUrl(URL.createObjectURL(blob))
            }
          }
        } catch (error) {
          console.warn('Could not fetch NFT image:', error)
        }
      } catch (error) {
        console.error('Error fetching position history:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [open, address, position.bondId])

  const expectedCoupon = (position.principal * position.apy / 100).toFixed(4)
  const maturityDate = new Date(position.maturityDate)
  const investedDate = new Date(position.investedDate)
  const daysRemaining = Math.ceil(
    (maturityDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  )

  const nftContract = process.env.NEXT_PUBLIC_NFT_CONTRACT || '0x035667589F3eac34089dc0e4155A768b9b448EE7'
  // Link to the NFT contract page on ArcScan (shows all tokens)
  const nftArcScanUrl = `https://testnet.arcscan.app/token/${nftContract}`

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{position.bondName}</DialogTitle>
          <DialogDescription>
            {position.series} · {position.issuer}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="certificate">NFT Certificate</TabsTrigger>
            <TabsTrigger value="history">Transaction History</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Key Metrics */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg">Position Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Units</span>
                    <span className="font-semibold tabular-nums">{position.units}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Principal</span>
                    <span className="font-semibold tabular-nums">
                      ${position.principal} {position.currency}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      APY
                    </span>
                    <span className="font-bold text-primary tabular-nums">{position.apy}%</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <Badge
                      variant={position.status === 'Redeemable' ? 'default' : 'outline'}
                      className={
                        position.status === 'Redeemable'
                          ? 'bg-primary/20 text-primary border-primary/30'
                          : ''
                      }
                    >
                      {position.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Timeline */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg">Timeline</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Calendar className="w-4 h-4" />
                      Invested Date
                    </div>
                    <p className="font-semibold">{investedDate.toLocaleDateString()}</p>
                  </div>
                  <Separator />
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Clock className="w-4 h-4" />
                      Maturity Date
                    </div>
                    <p className="font-semibold">{maturityDate.toLocaleDateString()}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {daysRemaining > 0 ? `${daysRemaining} days remaining` : 'Matured'}
                    </p>
                  </div>
                  <Separator />
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <DollarSign className="w-4 h-4" />
                      Expected Coupon
                    </div>
                    <p className="font-bold text-primary tabular-nums">
                      ${expectedCoupon} {position.currency}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Summary Card */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-lg">Investment Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Principal Invested</span>
                    <span className="font-semibold tabular-nums">
                      ${position.principal} {position.currency}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Expected Coupon ({position.apy}% APY)
                    </span>
                    <span className="font-semibold tabular-nums text-primary">
                      ${expectedCoupon} {position.currency}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-medium">Total at Maturity</span>
                    <span className="text-lg font-bold tabular-nums">
                      ${(position.principal + parseFloat(expectedCoupon)).toFixed(2)}{' '}
                      {position.currency}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* NFT Certificate Tab */}
          <TabsContent value="certificate" className="space-y-4 mt-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  NFT Certificate
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* NFT Image */}
                {nftImageUrl && (
                  <div className="rounded-lg border border-border overflow-hidden">
                    <img
                      src={nftImageUrl}
                      alt="Bond Certificate"
                      className="w-full h-auto"
                      onError={() => setNftImageUrl(null)}
                    />
                  </div>
                )}

                {/* NFT Details */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm text-muted-foreground">Token ID</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">{position.nftId}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => copyToClipboard(position.nftId, 'Token ID')}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm text-muted-foreground">Contract Address</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs">
                        {nftContract.slice(0, 6)}...{nftContract.slice(-4)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => copyToClipboard(nftContract, 'Contract Address')}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <FileText className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <div className="flex-1 text-xs leading-relaxed">
                      <p className="font-medium text-foreground mb-1">
                        Soulbound NFT Certificate
                      </p>
                      <p className="text-muted-foreground">
                        This NFT certificate represents your bond ownership on the ARC Network.
                        It is non-transferable (soulbound) and tied to your wallet address.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    asChild
                  >
                    <a href={nftArcScanUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4" />
                      View on ArcScan
                    </a>
                  </Button>
                  {nftImageUrl && (
                    <Button
                      variant="outline"
                      className="w-full gap-2"
                      onClick={() => window.open(nftImageUrl, '_blank')}
                    >
                      <ImageIcon className="w-4 h-4" />
                      View Full Image
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transaction History Tab */}
          <TabsContent value="history" className="space-y-4 mt-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-lg">Transaction History</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="py-8 text-center text-muted-foreground">
                    Loading transaction history...
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No transaction history found for this position.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center gap-4 p-4 rounded-lg border border-border hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                          {tx.type === 'subscription' && <Package className="w-5 h-5 text-primary" />}
                          {tx.type === 'coupon' && <TrendingUp className="w-5 h-5 text-primary" />}
                          {tx.type === 'redemption' && (
                            <CheckCircle2 className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-sm capitalize">{tx.type}</p>
                            <Badge variant="outline" className="text-xs">
                              {tx.currency}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {new Date(tx.date).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold tabular-nums">
                            {tx.type === 'subscription' ? '-' : '+'}${tx.amount.toLocaleString()}
                          </p>
                          {tx.txHash && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 mt-1"
                              asChild
                            >
                              <a
                                href={`https://testnet.arcscan.app/tx/${tx.txHash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

