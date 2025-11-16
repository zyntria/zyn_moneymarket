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
import { CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { TransactionPanel } from '@/components/transaction-panel'
import type { TransactionStatus } from '@/components/transaction-panel'

interface PayCouponDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bond: {
    id?: string
    name: string
    series: string
    apy: number
    unitsSubscribed: number
    principalPerUnit: number
    currency: string
  }
  investorCount: number
}

export function PayCouponDialog({ open, onOpenChange, bond, investorCount }: PayCouponDialogProps) {
  const [success, setSuccess] = useState(false)
  const [txPanelOpen, setTxPanelOpen] = useState(false)
  const [txStatus, setTxStatus] = useState<TransactionStatus>('signing')
  const [txHash, setTxHash] = useState('')
  const { address } = useAccount()

  const totalCoupon = (bond.unitsSubscribed * bond.principalPerUnit * bond.apy / 100).toFixed(2)

  const handlePayCoupon = async () => {
    if (!address) {
      toast.error('Please connect your wallet first')
      return
    }

    if (!bond.id) {
      toast.error('Bond ID missing')
      return
    }

    setTxPanelOpen(true)
    setTxStatus('signing')

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/v1'
      
      setTxStatus('broadcasting')
      
      // Call Railway API to distribute coupon
      const response = await fetch(`${API_URL}/yield/bonds/${bond.id}/distribute-coupon`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bond_id: bond.id,
          issuer_wallet: address,
          signature: '0x...' // TODO: Get real signature
        })
      })

      const data = await response.json()

      if (data.distribution_id || data.total_distributed) {
        setTxStatus('finalizing')
        setTimeout(() => {
          setTxStatus('finalized')
          setTxHash(data.tx_hash || '0x...')
          setSuccess(true)
          toast.success(`Coupon distributed: ${data.total_distributed || totalCoupon} ${bond.currency}`)
        }, 1500)
      } else {
        throw new Error(data.error || 'Coupon distribution failed')
      }
    } catch (error: any) {
      console.error('Pay coupon error:', error)
      toast.error(error.message || 'Failed to pay coupon')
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
            <DialogTitle>Pay Coupon</DialogTitle>
            <DialogDescription>
              {bond.name} · {bond.series}
            </DialogDescription>
          </DialogHeader>

          {!success ? (
            <div className="space-y-6 py-4">
              <Card className="glass-card">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Number of Investors</span>
                    <span className="font-semibold tabular-nums">{investorCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Coupon Rate</span>
                    <span className="font-semibold tabular-nums">{bond.apy}% APY</span>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <span className="text-sm font-medium">Total Coupon Payment</span>
                    <div className="text-right">
                      <p className="font-bold text-lg tabular-nums">${totalCoupon}</p>
                      <Badge variant="outline" className="text-xs mt-1">{bond.currency}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="p-4 rounded-lg bg-muted/30 border border-border">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  This will distribute coupon payments pro-rata to all current NFT bond holders. The transaction will be executed on ARC Network and is irreversible.
                </p>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button onClick={handlePayCoupon} className="glow-primary">
                  Confirm Payment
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
                <h3 className="text-xl font-heading font-semibold">Coupon Paid Successfully</h3>
                <p className="text-muted-foreground">
                  ${totalCoupon} distributed to {investorCount} investors
                </p>
              </div>
              <Button onClick={handleClose}>Close</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TransactionPanel
        isOpen={txPanelOpen}
        onClose={() => setTxPanelOpen(false)}
        title="Paying Coupon"
        status={txStatus}
        finalityTime={0.28}
        txHash="0x9c3e7a1f..."
      />
    </>
  )
}
