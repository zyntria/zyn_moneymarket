'use client'

import { useState } from 'react'
import { useAccount } from 'wagmi'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { AlertCircle, CheckCircle2, Flame } from 'lucide-react'
import { toast } from 'sonner'
import { TransactionPanel } from '@/components/transaction-panel'
import type { TransactionStatus } from '@/components/transaction-panel'

interface Position {
  bondId: string
  bondName: string
  series: string
  nftId: string
  units: number
  principal: number
  currency: 'USDC' | 'EURC'
  apy: number
}

interface RedeemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  position: Position
}

export function RedeemDialog({ open, onOpenChange, position }: RedeemDialogProps) {
  const [success, setSuccess] = useState(false)
  const [txPanelOpen, setTxPanelOpen] = useState(false)
  const [txStatus, setTxStatus] = useState<TransactionStatus>('signing')
  const [txHash, setTxHash] = useState('')
  const { address } = useAccount()

  const estimatedCoupon = (position.principal * position.apy / 100).toFixed(2)
  const totalRedemption = position.principal + parseFloat(estimatedCoupon)

  const handleRedeem = async () => {
    if (!address) {
      toast.error('Please connect your wallet first')
      return
    }

    setTxPanelOpen(true)
    setTxStatus('signing')

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/v1'
      
      setTxStatus('broadcasting')
      
      // Call Railway API to redeem
      const response = await fetch(`${API_URL}/yield/bonds/${position.bondId}/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bond_id: position.bondId,
          investor_wallet: address,
          units: position.units,
          nft_token_ids: [position.nftId], // TODO: Get all NFT IDs for position
          signature: '0x...' // TODO: Get real signature
        })
      })

      const data = await response.json()

      if (data.redemption_id || data.total_returned) {
        setTxStatus('finalizing')
        setTimeout(() => {
          setTxStatus('finalized')
          setTxHash(data.tx_hash || '0x...')
          setSuccess(true)
          toast.success('Bond redeemed successfully!')
        }, 1500)
      } else {
        throw new Error(data.error || 'Redemption failed')
      }
    } catch (error: any) {
      console.error('Redeem error:', error)
      toast.error(error.message || 'Failed to redeem bond')
      setTxPanelOpen(false)
    }
  }

  const handleClose = () => {
    setSuccess(false)
    onOpenChange(false)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redeem Bond</DialogTitle>
            <DialogDescription>
              {position.bondName} · {position.series}
            </DialogDescription>
          </DialogHeader>

          {!success ? (
            <div className="space-y-6 py-4">
              <Card className="glass-card">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Units</span>
                    <span className="font-semibold tabular-nums">{position.units}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Principal</span>
                    <span className="font-semibold tabular-nums">${position.principal}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Coupon ({position.apy}% APY)</span>
                    <span className="font-semibold tabular-nums text-primary">+${estimatedCoupon}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-medium">Total Redemption</span>
                    <div className="text-right">
                      <p className="font-bold text-lg tabular-nums">${totalRedemption.toFixed(2)}</p>
                      <Badge variant="outline" className="text-xs mt-1">{position.currency}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-start gap-3 p-4 rounded-lg bg-muted/30 border border-border">
                <Flame className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
                <div className="flex-1 text-xs leading-relaxed">
                  <p className="font-medium text-foreground mb-1">NFT Certificate Will Be Burned</p>
                  <p className="text-muted-foreground">
                    Your NFT certificate ({position.nftId}) will be permanently burned and {position.principal} {position.currency} will be sent to your wallet.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button onClick={handleRedeem} className="glow-primary">
                  Redeem Now
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 py-8 text-center">
              <div className="flex justify-center">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 glow-primary">
                  <CheckCircle2 className="w-8 h-8 text-primary" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-heading font-semibold">Redemption Complete</h3>
                <p className="text-muted-foreground">
                  ${totalRedemption.toFixed(2)} sent to your wallet
                </p>
              </div>
              <Card className="glass-card">
                <CardContent className="pt-6 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Principal</span>
                    <span className="font-semibold tabular-nums">${position.principal}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Coupon</span>
                    <span className="font-semibold tabular-nums text-primary">${estimatedCoupon}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">NFT Burned</span>
                    <span className="font-mono text-xs">{position.nftId}</span>
                  </div>
                </CardContent>
              </Card>
              <Button onClick={handleClose}>Close</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TransactionPanel
        isOpen={txPanelOpen}
        onClose={() => setTxPanelOpen(false)}
        title="Redeeming Bond"
        status={txStatus}
        finalityTime={0.31}
        txHash="0x2f5d7e9a..."
      />
    </>
  )
}
