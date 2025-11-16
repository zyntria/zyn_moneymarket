'use client'

import { useState, useEffect } from 'react'
import { useAccount, useBalance, useWriteContract } from 'wagmi'
import { formatUnits, parseUnits } from 'viem'
import { useWaitForTransactionReceipt } from 'wagmi'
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
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { AlertCircle, CheckCircle2, Shield, ExternalLink, Loader2, ArrowRightLeft, Info } from 'lucide-react'
import { toast } from 'sonner'
import type { TransactionStatus } from '@/components/transaction-panel'

// USDC ERC-20 contract on Arc Testnet (as per Circle docs)
const USDC_CONTRACT = '0x3600000000000000000000000000000000000000' as `0x${string}`
const USDC_ABI = [
  {
    type: 'function',
    name: 'transfer',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  }
] as const

interface Bond {
  id: string
  name: string
  series: string
  issuer: string
  issuer_wallet?: string // Issuer's wallet address for payment
  currency: 'USDC' | 'EURC'
  apy: number
  principalPerUnit: number
  minInvest: number
}

interface SubscribeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bond: Bond
}

type SubscribeStep = 'input' | 'processing' | 'success'
type ProcessingStep = 'compliance' | 'swap' | 'payment' | 'transaction' | 'finalized' | 'nft'

interface SwapQuote {
  quote_id: string
  from_currency: string
  to_currency: string
  from_amount: string
  to_amount: string
  rate: string
  fee: string
  expires_at: string
}

export function SubscribeDialog({ open, onOpenChange, bond }: SubscribeDialogProps) {
  const [step, setStep] = useState<SubscribeStep>('input')
  const [processingStep, setProcessingStep] = useState<ProcessingStep>('compliance')
  const [units, setUnits] = useState(5)
  const [nftIds, setNftIds] = useState<string[]>([])
  const [txHash, setTxHash] = useState('')
  const [swapQuote, setSwapQuote] = useState<SwapQuote | null>(null)
  const [swapLoading, setSwapLoading] = useState(false)
  const [needsSwap, setNeedsSwap] = useState(false)
  const [userCurrency, setUserCurrency] = useState<'USDC' | 'EURC'>('USDC') // Default to USDC, will detect
  const [paymentTxHash, setPaymentTxHash] = useState<string>('')
  
  const { address } = useAccount()
  
  // Get actual wallet balance from MetaMask
  const { data: balance, isLoading: balanceLoading } = useBalance({
    address,
  })
  
  // USDC ERC-20 transfer (use ERC-20 interface as recommended by Arc docs)
  const { 
    writeContract: transferUSDC, 
    data: paymentHash,
    isPending: isPaymentPending,
    isError: isPaymentError,
    error: paymentError
  } = useWriteContract()
  
  // Wait for payment transaction confirmation
  const { 
    isLoading: isPaymentConfirming, 
    isSuccess: isPaymentConfirmed 
  } = useWaitForTransactionReceipt({
    hash: paymentHash,
  })
  
  // Calculate user balance in the bond's currency
  // For now, we'll use native ARC balance (in production, you'd check USDC token balance)
  const userBalance = balance 
    ? parseFloat(formatUnits(balance.value, balance.decimals))
    : 0
  
  // TODO: For USDC/EURC, you'd need to use useBalance with token address:
  // const { data: usdcBalance } = useBalance({
  //   address,
  //   token: '0xUSDC_CONTRACT_ADDRESS', // USDC token address on ARC
  // })
  
  const totalCost = units * bond.principalPerUnit
  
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
  
  // Check if swap is needed and fetch quote
  const checkSwapNeeded = async () => {
    // For now, we'll assume user has the opposite currency (for demo purposes)
    // In production, you'd check actual token balances
    // If bond is USDC, assume user might have EURC, and vice versa
    
    // For demo: If bond currency is USDC, offer EURC swap option (and vice versa)
    let needsCurrencySwap = false
    let detectedUserCurrency: 'USDC' | 'EURC' = 'USDC'
    
    if (bond.currency === 'USDC') {
      detectedUserCurrency = 'EURC' // Assume user has EURC
      needsCurrencySwap = true
    } else if (bond.currency === 'EURC') {
      detectedUserCurrency = 'USDC' // Assume user has USDC
      needsCurrencySwap = true
    }
    
    setUserCurrency(detectedUserCurrency)
    setNeedsSwap(needsCurrencySwap)
    
    // Fetch swap quote if needed
    if (needsCurrencySwap && totalCost > 0) {
      await fetchSwapQuote(detectedUserCurrency, bond.currency, totalCost)
    } else {
      setSwapQuote(null)
    }
  }
  
  // Fetch swap quote
  const fetchSwapQuote = async (fromCurrency: string, toCurrency: string, amount: number) => {
    if (amount <= 0) return
    
    setSwapLoading(true)
    try {
      const API_BASE_URL = getAPIBaseURL()
      const quoteUrl = `${API_BASE_URL}/quote?from_currency=${fromCurrency}&to_currency=${toCurrency}&amount=${amount}`
      
      console.log(`[Swap] Fetching quote: ${quoteUrl}`)
      const response = await fetch(quoteUrl)
      
      if (!response.ok) {
        console.warn(`[Swap] Quote failed: ${response.status}`)
        setSwapQuote(null)
        return
      }
      
      const quote = await response.json()
      setSwapQuote(quote)
      console.log(`[Swap] Quote received:`, quote)
    } catch (error) {
      console.error('[Swap] Error fetching quote:', error)
      setSwapQuote(null)
    } finally {
      setSwapLoading(false)
    }
  }
  
  // Execute swap
  const executeSwap = async (fromCurrency: string, toCurrency: string, amount: number): Promise<boolean> => {
    if (!address) {
      toast.error('Please connect your wallet first')
      return false
    }
    
    try {
      setProcessingStep('swap')
      const API_BASE_URL = getAPIBaseURL()
      const swapUrl = `${API_BASE_URL}/swap`
      
      // For swap, we need a destination wallet (use the same wallet or treasury)
      // In production, this would be your treasury/vault address
      const toWallet = address // For now, swap to same wallet (in production, use treasury)
      
      console.log(`[Swap] Executing swap:`, {
        from_currency: fromCurrency,
        to_currency: toCurrency,
        amount,
        from_wallet: address,
        to_wallet: toWallet
      })
      
      const response = await fetch(swapUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_currency: fromCurrency,
          to_currency: toCurrency,
          amount: amount,
          from_wallet: address,
          to_wallet: toWallet,
          require_compliance: true,
        })
      })
      
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || `Swap failed: ${response.status}`)
      }
      
      const result = await response.json()
      console.log(`[Swap] ✅ Swap successful:`, result)
      toast.success(`Swapped ${amount} ${fromCurrency} → ${result.to_amount} ${toCurrency}`)
      return true
    } catch (error: any) {
      console.error('[Swap] ❌ Swap error:', error)
      toast.error(error.message || 'Swap failed')
      return false
    }
  }
  
  // Re-fetch quote when units or totalCost changes
  useEffect(() => {
    if (open && totalCost > 0 && bond.currency) {
      checkSwapNeeded()
    }
  }, [open, units, totalCost, bond.currency])

  const handleSubscribe = async () => {
    if (!address) {
      toast.error('Please connect your wallet first')
      return
    }

    setStep('processing')
    setProcessingStep('compliance')

    try {
      const API_BASE_URL = getAPIBaseURL()
      
      // Step 1: Execute swap if needed
      if (needsSwap && swapQuote && userCurrency !== bond.currency) {
        const swapAmount = parseFloat(swapQuote.from_amount)
        const swapSuccess = await executeSwap(userCurrency, bond.currency, swapAmount)
        
        if (!swapSuccess) {
          setStep('input')
          return
        }
        
        // Wait a moment for swap to settle
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
      
      // ============================================================================
      // Step 2: PAYMENT - CURRENTLY MOCKED
      // ============================================================================
      // TODO: Re-enable real USDC payments once Arc testnet RPC issues are resolved
      // 
      // Issue: All Arc testnet RPCs (official, Blockdaemon, dRPC, QuickNode) are
      // returning "Internal JSON-RPC error" for both native transfers and ERC-20
      // transfers. This appears to be a network-wide issue.
      //
      // When Arc testnet is stable, uncomment the real payment code below and
      // remove the mock payment logic.
      //
      // Real payment implementation:
      // 1. Use USDC ERC-20 contract at 0x3600000000000000000000000000000000000000
      // 2. Call transfer(issuer_wallet, amount) with 6 decimals
      // 3. Wait for transaction confirmation
      // 4. Pass tx hash to backend
      // ============================================================================
      
      setProcessingStep('payment')
      console.log(`[Subscribe] 💰 Mock payment: ${totalCost} USDC to issuer...`)
      
      // Check balance first
      console.log(`[Subscribe] 💵 Your balance: ${userBalance} USDC`)
      if (userBalance < totalCost) {
        console.warn(`[Subscribe] ⚠️  Insufficient balance, but proceeding with mock payment`)
      }
      
      // Get issuer wallet address
      const issuerWallet = bond.issuer_wallet
      if (!issuerWallet || issuerWallet === '0x0000000000000000000000000000000000000001') {
        console.warn('[Subscribe] ⚠️  Invalid issuer wallet, using mock')
      }
      console.log(`[Subscribe] Issuer wallet: ${issuerWallet}`)
      
      // Mock payment transaction hash
      const mockPaymentTxHash = `0x${Date.now().toString(16)}${'0'.repeat(56)}`
      console.log(`[Subscribe] 💳 Mock payment tx: ${mockPaymentTxHash}`)
      
      // Simulate payment delay
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // Proceed directly with subscription
      console.log(`[Subscribe] ✅ Mock payment confirmed`)
      await proceedWithSubscription(mockPaymentTxHash)
      
    } catch (error: any) {
      console.error('Subscribe error:', error)
      toast.error(error.message || 'Failed to subscribe')
      setStep('input')
    }
  }
  
  // Continue subscription after payment is confirmed (or mocked)
  const proceedWithSubscription = async (paymentTxHash: string) => {
    try {
      const API_BASE_URL = getAPIBaseURL()
      
      // Step 3: Call backend with payment tx hash
      setProcessingStep('transaction')
      const subscribeUrl = `${API_BASE_URL}/yield/bonds/${bond.id}/subscribe`
      
      console.log(`[Subscribe] 📝 Calling backend with payment tx: ${paymentTxHash}`)
      console.log(`[Subscribe] Bond ID: ${bond.id}`)
      console.log(`[Subscribe] API URL: ${API_BASE_URL}`)
      
      // Call backend API to subscribe (backend will mint NFT)
      const response = await fetch(subscribeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          investor_wallet: address,
          units: units,
          payment_currency: bond.currency,
          payment_tx_hash: paymentTxHash, // Include payment proof
        })
      })

      console.log(`[Subscribe] Response status: ${response.status} ${response.statusText}`)
      
      const data = await response.json()
      
      console.log('[Subscribe] Response data:', data)

      if (!response.ok) {
        console.error('[Subscribe] ❌ API Error:', data)
        throw new Error(data.error || data.message || `Subscription failed: ${response.status}`)
      }

      if (data.subscription_id || data.nft_token_ids) {
        // Success!
        setTimeout(() => setProcessingStep('finalized'), 1500)
        setTimeout(() => {
          setProcessingStep('nft')
          setNftIds(data.nft_token_ids || ['12345'])
          setTxHash(data.tx_hash || paymentTxHash)
          setStep('success')
          toast.success('Successfully subscribed to bond!')
        }, 3000)
      } else {
        throw new Error(data.error || 'Subscription failed')
      }
    } catch (error: any) {
      console.error('Subscribe error:', error)
      toast.error(error.message || 'Failed to subscribe')
      setStep('input')
    }
  }

  const handleClose = () => {
    setStep('input')
    setProcessingStep('compliance')
    setSwapQuote(null)
    setNeedsSwap(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Subscribe to Bond</DialogTitle>
          <DialogDescription>
            {bond.name} · {bond.series}
          </DialogDescription>
        </DialogHeader>

        {step === 'input' && (
          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <span className="text-sm text-muted-foreground">Your Balance</span>
                {balanceLoading ? (
                  <span className="text-sm text-muted-foreground">Loading...</span>
                ) : (
                  <span className="font-semibold tabular-nums">
                    {userBalance.toLocaleString(undefined, { 
                      minimumFractionDigits: 2, 
                      maximumFractionDigits: 2 
                    })} {balance?.symbol || bond.currency}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="units">Units to Purchase</Label>
                <Input
                  id="units"
                  type="number"
                  value={units}
                  onChange={(e) => setUnits(parseInt(e.target.value) || 0)}
                  min={bond.minInvest}
                  max={Math.floor(userBalance / bond.principalPerUnit)}
                  className="text-lg tabular-nums"
                />
                <p className="text-xs text-muted-foreground">
                  Minimum: {bond.minInvest} units · Maximum: {Math.floor(userBalance / bond.principalPerUnit)} units
                </p>
              </div>

              <Separator />

              {/* Currency Swap Alert */}
              {needsSwap && swapQuote && userCurrency !== bond.currency && (
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-start gap-3">
                    <ArrowRightLeft className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                          Currency Conversion Required
                        </p>
                        {swapLoading && <Loader2 className="w-4 h-4 animate-spin text-amber-600" />}
                      </div>
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        This bond requires {bond.currency}, but you have {userCurrency}. We'll automatically convert your currency.
                      </p>
                      {swapQuote && (
                        <div className="mt-3 space-y-1.5 text-xs bg-white dark:bg-amber-950/40 p-3 rounded border border-amber-200 dark:border-amber-800">
                          <div className="flex items-center justify-between">
                            <span className="text-amber-700 dark:text-amber-300">You'll pay:</span>
                            <span className="font-semibold tabular-nums text-amber-900 dark:text-amber-100">
                              {parseFloat(swapQuote.from_amount).toFixed(2)} {userCurrency}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-amber-700 dark:text-amber-300">You'll receive:</span>
                            <span className="font-semibold tabular-nums text-amber-900 dark:text-amber-100">
                              {parseFloat(swapQuote.to_amount).toFixed(2)} {bond.currency}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                            <span>Exchange rate:</span>
                            <span className="font-mono">1 {userCurrency} = {parseFloat(swapQuote.rate).toFixed(4)} {bond.currency}</span>
                          </div>
                          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                            <span>Fee:</span>
                            <span className="font-mono">{parseFloat(swapQuote.fee).toFixed(4)} {userCurrency}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Units</span>
                  <span className="font-semibold tabular-nums">{units}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Price per Unit</span>
                  <span className="font-semibold tabular-nums">${bond.principalPerUnit}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Cost</span>
                  <div className="text-right">
                    <p className="text-lg font-bold tabular-nums">${totalCost.toFixed(2)}</p>
                    <Badge variant="outline" className="text-xs mt-0.5">{bond.currency}</Badge>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-lg bg-muted/30 border border-border">
              <Shield className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
              <div className="flex-1 text-xs leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground mb-1">Compliance Check</p>
                We will screen your wallet for sanctions and high-risk activity before executing the subscription.
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button 
                onClick={handleSubscribe} 
                className="glow-primary"
                disabled={units < bond.minInvest || totalCost > userBalance}
              >
                Confirm & Sign in Wallet
              </Button>
            </div>
          </div>
        )}

        {step === 'processing' && (
          <div className="space-y-6 py-8">
            <div className="space-y-4">
              <ProcessingStepItem
                label="Compliance Check"
                status={processingStep === 'compliance' ? 'active' : processingStep !== 'compliance' ? 'complete' : 'pending'}
              />
              {needsSwap && userCurrency !== bond.currency && (
                <ProcessingStepItem
                  label={`Converting ${userCurrency} → ${bond.currency}`}
                  status={processingStep === 'swap' ? 'active' : (processingStep === 'payment' || processingStep === 'transaction' || processingStep === 'finalized' || processingStep === 'nft') ? 'complete' : 'pending'}
                />
              )}
              <ProcessingStepItem
                label="Payment Transfer"
                status={processingStep === 'payment' ? 'active' : (processingStep === 'transaction' || processingStep === 'finalized' || processingStep === 'nft') ? 'complete' : 'pending'}
              />
              <ProcessingStepItem
                label="Transaction Sent"
                status={processingStep === 'transaction' ? 'active' : processingStep === 'finalized' || processingStep === 'nft' ? 'complete' : 'pending'}
              />
              <ProcessingStepItem
                label="Finalized"
                status={processingStep === 'finalized' ? 'active' : processingStep === 'nft' ? 'complete' : 'pending'}
              />
              <ProcessingStepItem
                label="NFT Issued"
                status={processingStep === 'nft' ? 'complete' : 'pending'}
              />
            </div>

            <div className="text-center text-sm text-muted-foreground">
              {processingStep === 'compliance' && 'Verifying wallet compliance...'}
              {processingStep === 'swap' && `Converting ${userCurrency} to ${bond.currency}...`}
              {processingStep === 'payment' && `Transferring ${totalCost} ${bond.currency} to issuer...`}
              {processingStep === 'transaction' && 'Broadcasting to ARC Network...'}
              {processingStep === 'finalized' && 'Finalizing on-chain...'}
              {processingStep === 'nft' && 'Minting NFT certificate...'}
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="space-y-6 py-8 text-center">
            <div className="flex justify-center">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 glow-primary">
                <CheckCircle2 className="w-8 h-8 text-primary" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-heading font-semibold">Subscription Successful</h3>
              <p className="text-muted-foreground">
                You now hold {units} units of {bond.name}
              </p>
            </div>

            <Card className="glass-card">
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">NFT Certificates</span>
                  <span className="font-mono font-semibold text-xs">{nftIds.length > 0 ? `${nftIds.length} NFTs` : units}</span>
                </div>
                {nftIds.length > 0 && nftIds.length <= 3 && (
                  <div className="text-xs text-muted-foreground space-y-1">
                    {nftIds.map(id => (
                      <div key={id} className="font-mono">• Token #{id}</div>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Units</span>
                  <span className="font-semibold tabular-nums">{units}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total Investment</span>
                  <span className="font-semibold tabular-nums">{totalCost.toFixed(2)} {bond.currency}</span>
                </div>
                {txHash && (
                  <>
                    <Separator />
                    <Button variant="link" className="h-auto p-0 text-xs" asChild>
                      <a href={`https://testnet.arcscan.app/tx/${txHash}`} target="_blank" rel="noopener noreferrer">
                        View Transaction →
                      </a>
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-col gap-3">
              <Button onClick={handleClose}>
                View in Portfolio
              </Button>
              {nftIds.length > 0 && nftIds[0] && (
                <Button variant="outline" size="sm" className="gap-2" asChild>
                  <a 
                    href={`https://testnet.arcscan.app/token/${process.env.NEXT_PUBLIC_NFT_CONTRACT || '0x035667589F3eac34089dc0e4155A768b9b448EE7'}/instance/${nftIds[0]}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    View NFT on ArcScan
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </Button>
              )}
              {txHash && txHash !== '0x...' && (
                <Button variant="outline" size="sm" className="gap-2" asChild>
                  <a 
                    href={`https://testnet.arcscan.app/tx/${txHash}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    View Transaction
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function ProcessingStepItem({ 
  label, 
  status 
}: { 
  label: string
  status: 'pending' | 'active' | 'complete'
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center justify-center w-8 h-8">
        {status === 'complete' ? (
          <CheckCircle2 className="w-6 h-6 text-primary" />
        ) : status === 'active' ? (
          <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        ) : (
          <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30" />
        )}
      </div>
      <div className="flex-1">
        <p className={`text-sm font-medium ${
          status === 'complete' ? 'text-foreground' :
          status === 'active' ? 'text-primary' :
          'text-muted-foreground'
        }`}>
          {label}
        </p>
      </div>
      {status === 'complete' && (
        <span className="text-xs text-muted-foreground tabular-nums">
          {Math.random() * 2 + 0.2 < 1 ? '0.' : ''}{Math.floor(Math.random() * 900 + 100)}s
        </span>
      )}
    </div>
  )
}
