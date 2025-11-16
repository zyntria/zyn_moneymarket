'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react'
import { TransactionPanel } from '@/components/transaction-panel'
import type { TransactionStatus } from '@/components/transaction-panel'

interface CreateBondDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateBondDialog({ open, onOpenChange }: CreateBondDialogProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [bondName, setBondName] = useState('')
  const [series, setSeries] = useState('')
  const [currency, setCurrency] = useState<'USDC' | 'EURC'>('USDC')
  const [totalUnits, setTotalUnits] = useState(1000)
  const [couponRate, setCouponRate] = useState(5.0)
  const [tenor, setTenor] = useState<'7' | '14' | '30'>('7')
  const [txPanelOpen, setTxPanelOpen] = useState(false)
  const [txStatus, setTxStatus] = useState<TransactionStatus>('signing')

  const principalPerUnit = 1.0
  const totalSize = totalUnits * principalPerUnit
  const maturityDate = new Date(Date.now() + parseInt(tenor) * 24 * 60 * 60 * 1000)

  const handleClose = () => {
    setStep(1)
    setBondName('')
    setSeries('')
    onOpenChange(false)
  }

  const handleIssueBond = () => {
    setTxPanelOpen(true)
    setTxStatus('signing')
    
    // Simulate transaction flow
    setTimeout(() => setTxStatus('broadcasting'), 1500)
    setTimeout(() => setTxStatus('finalizing'), 2500)
    setTimeout(() => {
      setTxStatus('finalized')
      setStep(3)
    }, 3500)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-heading">Create New Bond</DialogTitle>
            <DialogDescription>
              Issue a new bond on ARC Network
            </DialogDescription>
          </DialogHeader>

          {/* Step Indicator */}
          <div className="flex items-center justify-center gap-2 py-4">
            <StepIndicator step={1} currentStep={step} label="Terms" />
            <div className="w-12 h-px bg-border" />
            <StepIndicator step={2} currentStep={step} label="Review" />
            <div className="w-12 h-px bg-border" />
            <StepIndicator step={3} currentStep={step} label="Complete" />
          </div>

          {step === 1 && (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bondName">Bond Name</Label>
                  <Input
                    id="bondName"
                    placeholder="Corporate Note"
                    value={bondName}
                    onChange={(e) => setBondName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="series">Series</Label>
                  <Input
                    id="series"
                    placeholder="Series A"
                    value={series}
                    onChange={(e) => setSeries(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Currency</Label>
                <RadioGroup value={currency} onValueChange={(v) => setCurrency(v as 'USDC' | 'EURC')}>
                  <div className="flex gap-3">
                    <div className="flex items-center space-x-2 flex-1">
                      <RadioGroupItem value="USDC" id="usdc" />
                      <Label htmlFor="usdc" className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors">
                          <Badge variant="outline" className="text-primary border-primary/30">USDC</Badge>
                          <span className="text-sm">USD Coin</span>
                        </div>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 flex-1">
                      <RadioGroupItem value="EURC" id="eurc" />
                      <Label htmlFor="eurc" className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors">
                          <Badge variant="outline" className="text-primary border-primary/30">EURC</Badge>
                          <span className="text-sm">Euro Coin</span>
                        </div>
                      </Label>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Total Units</Label>
                  <span className="text-sm font-semibold tabular-nums">{totalUnits.toLocaleString()}</span>
                </div>
                <Slider
                  value={[totalUnits]}
                  onValueChange={([v]) => setTotalUnits(v)}
                  min={100}
                  max={10000}
                  step={100}
                  className="py-4"
                />
                <p className="text-xs text-muted-foreground">
                  Total size: ${totalSize.toLocaleString()} {currency} (@ ${principalPerUnit}/unit)
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Coupon Rate (APY)</Label>
                  <span className="text-sm font-semibold tabular-nums">{couponRate.toFixed(1)}%</span>
                </div>
                <Slider
                  value={[couponRate]}
                  onValueChange={([v]) => setCouponRate(v)}
                  min={1}
                  max={15}
                  step={0.1}
                  className="py-4"
                />
              </div>

              <div className="space-y-2">
                <Label>Tenor</Label>
                <RadioGroup value={tenor} onValueChange={(v) => setTenor(v as '7' | '14' | '30')}>
                  <div className="grid grid-cols-3 gap-3">
                    {['7', '14', '30'].map((days) => (
                      <div key={days} className="flex items-center space-x-2">
                        <RadioGroupItem value={days} id={`tenor-${days}`} />
                        <Label htmlFor={`tenor-${days}`} className="flex-1 cursor-pointer">
                          <div className="p-3 rounded-lg border border-border hover:border-primary/50 transition-colors text-center">
                            <span className="text-sm font-semibold">{days} days</span>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
                <p className="text-xs text-muted-foreground">
                  Maturity date: {maturityDate.toLocaleDateString()}
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button onClick={() => setStep(2)} disabled={!bondName || !series}>
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 py-4">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg">Bond Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Bond Name</p>
                      <p className="font-semibold">{bondName} · {series}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Currency</p>
                      <Badge variant="outline" className="text-primary border-primary/30">{currency}</Badge>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Total Size</p>
                      <p className="font-semibold tabular-nums">${totalSize.toLocaleString()} {currency}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Units</p>
                      <p className="font-semibold tabular-nums">{totalUnits.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Coupon Rate</p>
                      <p className="font-semibold tabular-nums">{couponRate.toFixed(1)}% APY</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Tenor</p>
                      <p className="font-semibold">{tenor} days</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-start gap-3 p-4 rounded-lg bg-accent/10 border border-accent/30">
                <AlertCircle className="w-5 h-5 text-accent mt-0.5" />
                <div className="flex-1 text-sm">
                  <p className="font-medium text-accent mb-1">Important Notice</p>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Funds are held in smart-contract escrow on ARC. You cannot access investor funds until maturity/redemption. This transaction will be recorded permanently on the blockchain.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                <Button onClick={handleIssueBond} className="glow-primary">
                  Issue Bond on ARC
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 py-8 text-center">
              <div className="flex justify-center">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 glow-primary">
                  <CheckCircle2 className="w-8 h-8 text-primary" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-heading font-semibold">Bond Issued Successfully</h3>
                <p className="text-muted-foreground">
                  {bondName} · {series}
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50">
                <span className="text-xs text-muted-foreground">Bond ID:</span>
                <span className="text-sm font-mono font-semibold">BOND-{Math.random().toString(36).substr(2, 6).toUpperCase()}</span>
              </div>
              <div className="flex justify-center gap-3 pt-4">
                <Button variant="outline" onClick={handleClose}>Close</Button>
                <Button onClick={handleClose}>
                  View Bond Detail
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TransactionPanel
        isOpen={txPanelOpen}
        onClose={() => setTxPanelOpen(false)}
        title="Issuing Bond"
        status={txStatus}
        finalityTime={0.34}
        txHash="0x7d8f9a2b..."
      />
    </>
  )
}

function StepIndicator({ step, currentStep, label }: { step: number; currentStep: number; label: string }) {
  const isActive = step === currentStep
  const isComplete = step < currentStep

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 transition-colors ${
        isComplete ? 'bg-primary border-primary' :
        isActive ? 'border-primary text-primary' :
        'border-border text-muted-foreground'
      }`}>
        {isComplete ? (
          <CheckCircle2 className="w-4 h-4 text-primary-foreground" />
        ) : (
          <span className="text-sm font-semibold">{step}</span>
        )}
      </div>
      <span className={`text-xs ${isActive ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
        {label}
      </span>
    </div>
  )
}

// Need to import Card components
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
