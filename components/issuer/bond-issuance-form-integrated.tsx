"use client"

import { useState, useEffect } from "react"
import { useAccount } from "wagmi"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { CheckCircle2, ArrowRight, FileText, Shield, DollarSign, Loader2, CalendarIcon, Clock, AlertTriangle, ExternalLink, Sparkles } from "lucide-react"
import { registerIssuer, issueBond, getCurrencies, type IssuerRegistration, type BondIssuance, type Currency } from "@/lib/api"
import { checkWalletCompliance, isWalletApproved, getRiskLevel, type ComplianceResult } from "@/lib/compliance"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Step = 1 | 2 | 3 | 4

interface BondDetails {
  // Issuer Info
  issuerWallet: string
  issuerName: string
  jurisdiction: string
  contactEmail: string
  
  // Bond Details
  bondName: string
  currency: string
  principalPerUnit: string
  unitsOffered: string
  interestRate: string
  couponFrequency: string
  tenor: string
  
  // Subscription Period
  subscriptionStartDate: Date | undefined
  subscriptionStartTime: string
  subscriptionEndDate: Date | undefined
  subscriptionEndTime: string
  
  // Other
  transferability: string
  description: string
}

export default function BondIssuanceFormIntegrated() {
  const router = useRouter()
  const { address } = useAccount()
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [complianceResult, setComplianceResult] = useState<ComplianceResult | null>(null)
  const [isCheckingCompliance, setIsCheckingCompliance] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  const [issuedBondData, setIssuedBondData] = useState<{
    bondId: string
    bondName: string
    bondIssueTx: string | null
  } | null>(null)
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [currenciesLoading, setCurrenciesLoading] = useState(false)
  const [formData, setFormData] = useState<BondDetails>({
    issuerWallet: "",
    issuerName: "",
    jurisdiction: "",
    contactEmail: "",
    bondName: "",
    currency: "USDC",
    principalPerUnit: "1000",
    unitsOffered: "1000",
    interestRate: "5.0",
    couponFrequency: "QUARTERLY",
    tenor: "90",
    subscriptionStartDate: undefined,
    subscriptionStartTime: "09:00",
    subscriptionEndDate: undefined,
    subscriptionEndTime: "17:00",
    transferability: "SOULBOUND",
    description: "",
  })

  // Auto-fill wallet address from MetaMask when connected
  useEffect(() => {
    if (address) {
      setFormData((prev) => ({ ...prev, issuerWallet: address }))
    }
  }, [address])

  // Fetch currencies from API
  useEffect(() => {
    const fetchCurrencies = async () => {
      setCurrenciesLoading(true)
      try {
        const result = await getCurrencies()
        if (result.success && result.data?.currencies) {
          // Filter to only available currencies
          const available = result.data.currencies.filter((c: Currency) => c.available !== false)
          setCurrencies(available)
        }
      } catch (error) {
        console.error('Failed to fetch currencies:', error)
      } finally {
        setCurrenciesLoading(false)
      }
    }
    fetchCurrencies()
  }, [])

  const updateField = (field: keyof BondDetails, value: string | Date | undefined) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Reset compliance when wallet changes
    if (field === 'issuerWallet') {
      setComplianceResult(null)
    }
  }

  const handleComplianceCheck = async () => {
    if (!formData.issuerWallet) {
      toast.error('Please enter issuer wallet address')
      return
    }

    setIsCheckingCompliance(true)
    try {
      const result = await checkWalletCompliance(formData.issuerWallet)
      setComplianceResult(result)
      
      if (isWalletApproved(result)) {
        toast.success('✅ Compliance check passed!')
      } else {
        toast.error(`❌ Compliance check failed: ${result.message}`)
      }
    } catch (error) {
      toast.error('Failed to check compliance')
      console.error(error)
    } finally {
      setIsCheckingCompliance(false)
    }
  }

  const steps = [
    { number: 1, title: "Issuer Details", icon: FileText },
    { number: 2, title: "Bond Terms", icon: DollarSign },
    { number: 3, title: "Schedule", icon: Shield },
    { number: 4, title: "Review & Submit", icon: CheckCircle2 },
  ]

  const getStepStatus = (stepNum: number) => {
    if (stepNum < currentStep) return "complete"
    if (stepNum === currentStep) return "active"
    return "inactive"
  }

  const validateStep = (step: Step): boolean => {
    switch (step) {
      case 1:
        // Require compliance check to pass
        const hasBasicInfo = !!(formData.issuerWallet && formData.issuerName && formData.contactEmail && formData.jurisdiction)
        const hasCompliance = complianceResult && isWalletApproved(complianceResult)
        return hasBasicInfo && hasCompliance
      case 2:
        return !!(formData.bondName && formData.principalPerUnit && formData.unitsOffered && formData.interestRate && formData.tenor)
      case 3:
        return !!(formData.subscriptionStartDate && formData.subscriptionEndDate)
      case 4:
        return true
      default:
        return false
    }
  }

  const handleNext = () => {
    if (!validateStep(currentStep)) {
      toast.error("Please fill in all required fields")
      return
    }
    if (currentStep < 4) {
      setCurrentStep((prev) => (prev + 1) as Step)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as Step)
    }
  }

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) {
      toast.error("Please complete all required fields")
      return
    }

    setIsSubmitting(true)

    try {
      // Step 1: Register Issuer (if not already registered)
      toast.info("Registering you as an issuer...")
      const issuerData: IssuerRegistration = {
        issuer_wallet: formData.issuerWallet,
        legal_name: formData.issuerName,
        jurisdiction: formData.jurisdiction,
        contact_email: formData.contactEmail,
      }

      const issuerResult = await registerIssuer(issuerData)
      
      // Get issuer_id - either from registration result or fetch if already registered
      let issuerId: string
      
      if (issuerResult.success && issuerResult.data?.issuer_id) {
        // Successfully registered - use the new issuer_id
        issuerId = issuerResult.data.issuer_id
        toast.success("✅ Issuer registered successfully!")
      } else {
        // If issuer already exists, fetch issuer info to get issuer_id
        if (issuerResult.error?.includes('already registered') || issuerResult.error?.includes('exists')) {
          toast.info("Issuer already registered, fetching issuer details...")
          
          // Fetch issuer info to get issuer_id
          // Determine API URL (localhost vs production)
          const isLocalhost = typeof window !== 'undefined' && 
                             (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
          const API_BASE_URL = isLocalhost 
            ? 'http://localhost:4000/v1'
            : (process.env.NEXT_PUBLIC_API_BASE_URL || 
               process.env.NEXT_PUBLIC_API_URL || 
               'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1')
          
          try {
            const issuerInfoResponse = await fetch(`${API_BASE_URL}/yield/issuer/${formData.issuerWallet}`)
            if (issuerInfoResponse.ok) {
              const issuerInfo = await issuerInfoResponse.json()
              issuerId = issuerInfo.issuer_id
              toast.success("✅ Found existing issuer registration!")
            } else {
              throw new Error("Could not fetch issuer info")
            }
          } catch (error: any) {
            toast.error("Could not fetch issuer details. Please try again.")
            setIsSubmitting(false)
            return
          }
        } else if (issuerResult.error?.includes('similar to protected') || issuerResult.error?.includes('institutional brand')) {
          // Protected brand name - allow user to go back and change it
          toast.error(issuerResult.error || "Issuer name validation failed")
          setIsSubmitting(false)
          
          // Show alert with option to go back
          if (typeof window !== 'undefined' && window.confirm(
            `${issuerResult.error}\n\nClick OK to go back and change the issuer name, or Cancel to stay here.`
          )) {
            // Go back to Step 1 (Issuer Details)
            setCurrentStep(1)
          }
          return
        } else {
          // Other error - fail
          toast.error(issuerResult.error || "Failed to register issuer")
          setIsSubmitting(false)
          return
        }
      }

      // Step 2: Issue Bond and Create Listing
      toast.info("Creating bond listing...")
      
      // Combine date and time for start
      const startDateTime = new Date(formData.subscriptionStartDate!)
      const [startHour, startMinute] = formData.subscriptionStartTime.split(':')
      startDateTime.setHours(parseInt(startHour), parseInt(startMinute), 0, 0)
      
      // Combine date and time for end
      const endDateTime = new Date(formData.subscriptionEndDate!)
      const [endHour, endMinute] = formData.subscriptionEndTime.split(':')
      endDateTime.setHours(parseInt(endHour), parseInt(endMinute), 0, 0)
      
      const bondData: BondIssuance = {
        issuer_id: issuerId,
        issuer_wallet: formData.issuerWallet,
        currency: formData.currency as any,
        series_name: formData.bondName,
        principal_per_unit: formData.principalPerUnit,
        units_offered: parseInt(formData.unitsOffered),
        coupon_rate_bps: parseFloat(formData.interestRate) * 100,
        coupon_frequency: formData.couponFrequency as any,
        tenor_days: parseInt(formData.tenor),
        subscription_start: startDateTime.toISOString(),
        subscription_end: endDateTime.toISOString(),
        transferability: formData.transferability as any,
      }

      const bondResult = await issueBond(bondData)

      if (!bondResult.success || !bondResult.data) {
        toast.error(bondResult.error || "Failed to issue bond")
        setIsSubmitting(false)
        return
      }

      // Success! Show success dialog
      setIsSubmitting(false)
      
      const bondName = formData.bondName || bondResult.data?.series_name || 'Your bond'
      const bondId = bondResult.data?.bond_id || ''
      const bondIssueTx = bondResult.data?.bond_issue_tx || null
      
      // Debug logging
      console.log('[Bond Issuance] API Response:', bondResult.data)
      console.log('[Bond Issuance] Bond Issue TX:', bondIssueTx)
      
      // Store bond data for success dialog
      setIssuedBondData({
        bondId,
        bondName,
        bondIssueTx,
      })
      
      // Show success dialog
      setShowSuccessDialog(true)

    } catch (error: any) {
      console.error("Error issuing bond:", error)
      toast.error(error.message || "Failed to issue bond. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSuccessDialogClose = () => {
    setShowSuccessDialog(false)
    setIssuedBondData(null)
    // Redirect to dashboard
    router.push("/issuer?tab=dashboard")
  }

  const handleViewMarketplace = () => {
    setShowSuccessDialog(false)
    router.push("/marketplace")
  }

  return (
    <>
      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">
              <div className="flex justify-center mb-4">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 glow-primary">
                  <CheckCircle2 className="w-8 h-8 text-primary" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-heading font-semibold">Bond Issued Successfully!</h3>
                <p className="text-muted-foreground font-normal">
                  {issuedBondData?.bondName || 'Your bond'} is now live
                </p>
              </div>
            </DialogTitle>
            <DialogDescription className="text-center pt-4">
              Your bond has been registered and is now available on the marketplace
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {issuedBondData?.bondId && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50 w-full justify-center">
                <span className="text-xs text-muted-foreground">Bond ID:</span>
                <span className="text-sm font-mono font-semibold">{issuedBondData.bondId}</span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <Button 
                onClick={handleViewMarketplace}
                className="w-full gap-2"
              >
                <Sparkles className="w-4 h-4" />
                View in Marketplace
              </Button>
              
              {issuedBondData?.bondIssueTx ? (
                <Button 
                  variant="outline" 
                  className="w-full gap-2" 
                  asChild
                >
                  <a 
                    href={`https://testnet.arcscan.app/tx/${issuedBondData.bondIssueTx}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    View on ArcScan
                  </a>
                </Button>
              ) : (
                <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/30 border border-border text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>On-chain transaction pending...</span>
                </div>
              )}
              
              <Button 
                variant="outline" 
                onClick={handleSuccessDialogClose}
                className="w-full"
              >
                Go to Dashboard
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Gradient backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        <div className="min-h-screen flex flex-col items-center justify-center py-12 px-6">
          <div className="w-full max-w-2xl">
            {/* Progress Header */}
            <div className="mb-8 text-center">
              <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-accent via-primary to-accent bg-clip-text text-transparent mb-3">Issue New Bond</h1>
              <p className="text-muted-foreground">Create a tokenized debt instrument on the Arc blockchain</p>
            </div>

        {/* Step Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => {
              const status = getStepStatus(step.number)
              const Icon = step.icon
              return (
                <div key={step.number} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition-colors ${
                        status === "complete"
                          ? "border-accent bg-accent text-accent-foreground"
                          : status === "active"
                            ? "border-accent bg-background text-accent"
                            : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      {status === "complete" ? <CheckCircle2 className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
                    </div>
                    <p
                      className={`mt-2 text-xs font-medium ${
                        status === "active" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {step.title}
                    </p>
                  </div>
                  {index < steps.length - 1 && (
                    <div className="flex-1 mx-4 mt-[-24px]">
                      <div className={`h-0.5 transition-colors ${status === "complete" ? "bg-accent" : "bg-border"}`} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <Progress value={(currentStep / 4) * 100} className="h-1" />
        </div>

            {/* Form Content */}
            <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-2xl">{steps[currentStep - 1].title}</CardTitle>
                <CardDescription>
                  {currentStep === 1 && "Register as an issuer with your wallet and company details"}
                  {currentStep === 2 && "Set the financial terms and bond structure"}
                  {currentStep === 3 && "Define the subscription period"}
                  {currentStep === 4 && "Review all details before submitting"}
                </CardDescription>
              </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Issuer Details */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="issuerWallet">Issuer Wallet Address *</Label>
                  <Input
                    id="issuerWallet"
                    placeholder="0x..."
                    value={formData.issuerWallet}
                    onChange={(e) => updateField("issuerWallet", e.target.value)}
                    disabled={!!address} // Disable if wallet is connected (auto-filled)
                    className={address ? "bg-muted/50 cursor-not-allowed" : ""}
                  />
                  <p className="text-xs text-muted-foreground">
                    {address ? "Auto-filled from your connected wallet" : "Your EVM wallet address"}
                  </p>
                  {!address && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Connect your wallet to auto-fill this field
                    </p>
                  )}
                </div>

                {/* Compliance Check */}
                <Card className={cn(
                  "border-2",
                  complianceResult 
                    ? isWalletApproved(complianceResult)
                      ? "border-green-500 bg-green-500/10"
                      : "border-red-500 bg-red-500/10"
                    : "border-border"
                )}>
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h4 className="font-semibold text-sm flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          KYC/AML Compliance Check *
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Verify wallet against sanctions lists and fraud databases
                        </p>
                      </div>
                      <Button
                        variant={complianceResult ? "outline" : "default"}
                        size="sm"
                        onClick={handleComplianceCheck}
                        disabled={!formData.issuerWallet || isCheckingCompliance}
                      >
                        {isCheckingCompliance ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Checking...
                          </>
                        ) : complianceResult ? (
                          'Re-check'
                        ) : (
                          'Run Check'
                        )}
                      </Button>
                    </div>

                    {complianceResult && (
                      <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">Status:</span>
                          <span className={cn(
                            "font-semibold flex items-center gap-1",
                            isWalletApproved(complianceResult) 
                              ? "text-green-600" 
                              : "text-red-600"
                          )}>
                            {isWalletApproved(complianceResult) ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                Approved
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="h-4 w-4" />
                                {complianceResult.status === 'flagged' ? 'Flagged' : 'Rejected'}
                              </>
                            )}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">Risk Score:</span>
                          <span className={cn(
                            "font-semibold",
                            getRiskLevel(complianceResult.risk_score).color === 'green' 
                              ? "text-green-600"
                              : getRiskLevel(complianceResult.risk_score).color === 'yellow'
                              ? "text-yellow-600"
                              : "text-red-600"
                          )}>
                            {complianceResult.risk_score}/100 - {getRiskLevel(complianceResult.risk_score).label}
                          </span>
                        </div>

                        <div className="space-y-1 text-xs pt-2">
                          <div className="flex items-center gap-2">
                            <span className={complianceResult.checks.sanctions ? "text-green-600" : "text-red-600"}>
                              {complianceResult.checks.sanctions ? "✓" : "✗"}
                            </span>
                            <span>Sanctions Check</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={!complianceResult.checks.high_risk ? "text-green-600" : "text-red-600"}>
                              {!complianceResult.checks.high_risk ? "✓" : "✗"}
                            </span>
                            <span>High Risk Assessment</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={!complianceResult.checks.fraud ? "text-green-600" : "text-red-600"}>
                              {!complianceResult.checks.fraud ? "✓" : "✗"}
                            </span>
                            <span>Fraud Detection</span>
                          </div>
                        </div>

                        <p className="text-xs text-muted-foreground pt-2">
                          {complianceResult.message}
                        </p>
                      </div>
                    )}

                    {!complianceResult && formData.issuerWallet && (
                      <p className="text-xs text-yellow-600 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Please run compliance check before proceeding
                      </p>
                    )}
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  <Label htmlFor="issuerName">Legal Company Name *</Label>
                  <Input
                    id="issuerName"
                    placeholder="e.g., Acme Corporation"
                    value={formData.issuerName}
                    onChange={(e) => updateField("issuerName", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Contact Email *</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    placeholder="treasury@company.com"
                    value={formData.contactEmail}
                    onChange={(e) => updateField("contactEmail", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jurisdiction">Jurisdiction *</Label>
                  <Select value={formData.jurisdiction} onValueChange={(value) => updateField("jurisdiction", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select jurisdiction" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="US">🇺🇸 United States</SelectItem>
                      <SelectItem value="GB">🇬🇧 United Kingdom</SelectItem>
                      <SelectItem value="SG">🇸🇬 Singapore</SelectItem>
                      <SelectItem value="CH">🇨🇭 Switzerland</SelectItem>
                      <SelectItem value="DE">🇩🇪 Germany</SelectItem>
                      <SelectItem value="FR">🇫🇷 France</SelectItem>
                      <SelectItem value="JP">🇯🇵 Japan</SelectItem>
                      <SelectItem value="HK">🇭🇰 Hong Kong</SelectItem>
                      <SelectItem value="AE">🇦🇪 UAE</SelectItem>
                      <SelectItem value="BR">🇧🇷 Brazil</SelectItem>
                      <SelectItem value="CA">🇨🇦 Canada</SelectItem>
                      <SelectItem value="AU">🇦🇺 Australia</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Legal jurisdiction where your entity is registered
                  </p>
                </div>
              </div>
            )}

            {/* Step 2: Bond Terms */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="bondName">Bond Series Name *</Label>
                  <Input
                    id="bondName"
                    placeholder="e.g., Q1 2025 Working Capital"
                    value={formData.bondName}
                    onChange={(e) => updateField("bondName", e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency *</Label>
                    <Select value={formData.currency} onValueChange={(value) => updateField("currency", value)} disabled={currenciesLoading}>
                      <SelectTrigger>
                        <SelectValue placeholder={currenciesLoading ? "Loading currencies..." : "Select currency"} />
                      </SelectTrigger>
                      <SelectContent>
                        {currencies.length > 0 ? (
                          currencies.map((currency) => (
                            <SelectItem key={currency.symbol} value={currency.symbol}>
                              {currency.symbol} - {currency.name}
                            </SelectItem>
                          ))
                        ) : (
                          <>
                            <SelectItem value="USDC">USDC - USD Coin</SelectItem>
                            <SelectItem value="EURC">EURC - Euro Coin</SelectItem>
                            <SelectItem value="JPYC">JPYC - Japanese Yen Coin</SelectItem>
                            <SelectItem value="BRLA">BRLA - Brazilian Real Coin</SelectItem>
                            <SelectItem value="USYC">USYC - Hashnote Short Duration Yield Coin</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="principalPerUnit">Principal per Unit *</Label>
                    <Input
                      id="principalPerUnit"
                      type="number"
                      placeholder="1000"
                      value={formData.principalPerUnit}
                      onChange={(e) => updateField("principalPerUnit", e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="unitsOffered">Units Offered *</Label>
                    <Input
                      id="unitsOffered"
                      type="number"
                      placeholder="1000"
                      value={formData.unitsOffered}
                      onChange={(e) => updateField("unitsOffered", e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="interestRate">Coupon Rate (%) *</Label>
                    <Input
                      id="interestRate"
                      type="number"
                      step="0.1"
                      placeholder="5.0"
                      value={formData.interestRate}
                      onChange={(e) => updateField("interestRate", e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="couponFrequency">Coupon Frequency *</Label>
                    <Select value={formData.couponFrequency} onValueChange={(value) => updateField("couponFrequency", value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MONTHLY">Monthly</SelectItem>
                        <SelectItem value="QUARTERLY">Quarterly</SelectItem>
                        <SelectItem value="BULLET">Bullet (Maturity)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tenor">Tenor (Days) *</Label>
                    <Input
                      id="tenor"
                      type="number"
                      placeholder="90"
                      value={formData.tenor}
                      onChange={(e) => updateField("tenor", e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="transferability">Transferability *</Label>
                  <Select value={formData.transferability} onValueChange={(value) => updateField("transferability", value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SOULBOUND">Soulbound (Non-transferable)</SelectItem>
                      <SelectItem value="RESTRICTED">Restricted Transfer</SelectItem>
                      <SelectItem value="FREELY">Freely Transferable</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the purpose of this bond offering..."
                    value={formData.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            )}

            {/* Step 3: Schedule */}
            {currentStep === 3 && (
              <div className="space-y-6">
                {/* Subscription Start */}
                <div className="space-y-4">
                  <Label>Subscription Start Date & Time *</Label>
                  <div className="grid gap-4">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal bg-transparent",
                            !formData.subscriptionStartDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.subscriptionStartDate ? (
                            format(formData.subscriptionStartDate, "PPP")
                          ) : (
                            <span>Pick start date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.subscriptionStartDate}
                          onSelect={(date) => updateField("subscriptionStartDate", date)}
                          initialFocus
                          disabled={(date) => date < new Date()}
                        />
                      </PopoverContent>
                    </Popover>
                    
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <Input
                        type="time"
                        value={formData.subscriptionStartTime}
                        onChange={(e) => updateField("subscriptionStartTime", e.target.value)}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">When investors can start subscribing</p>
                </div>

                {/* Subscription End */}
                <div className="space-y-4">
                  <Label>Subscription End Date & Time *</Label>
                  <div className="grid gap-4">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal bg-transparent",
                            !formData.subscriptionEndDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.subscriptionEndDate ? (
                            format(formData.subscriptionEndDate, "PPP")
                          ) : (
                            <span>Pick end date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.subscriptionEndDate}
                          onSelect={(date) => updateField("subscriptionEndDate", date)}
                          initialFocus
                          disabled={(date) => {
                            const minDate = formData.subscriptionStartDate || new Date()
                            return date < minDate
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                    
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <Input
                        type="time"
                        value={formData.subscriptionEndTime}
                        onChange={(e) => updateField("subscriptionEndTime", e.target.value)}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">When the subscription period closes</p>
                </div>

                <Card className="bg-muted/50 border-accent/20">
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground">
                      <strong className="text-foreground">Note:</strong> After the subscription period ends,
                      the bond will be issued on-chain and NFT certificates will be minted for investors.
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4">Review Bond Details</h3>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Issuer</p>
                        <p className="font-medium">{formData.issuerName}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Bond Name</p>
                        <p className="font-medium">{formData.bondName}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Total Raise</p>
                        <p className="font-medium">
                          {(parseFloat(formData.principalPerUnit) * parseFloat(formData.unitsOffered)).toLocaleString()} {formData.currency}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Coupon Rate</p>
                        <p className="font-medium">{formData.interestRate}% APY</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Tenor</p>
                        <p className="font-medium">{formData.tenor} days</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Frequency</p>
                        <p className="font-medium">{formData.couponFrequency}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Units</p>
                        <p className="font-medium">{formData.unitsOffered} units @ {formData.principalPerUnit} {formData.currency}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Transferability</p>
                        <p className="font-medium">{formData.transferability}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <Card className="bg-accent/10 border-accent/20">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                      <div className="space-y-2 text-sm">
                        <p className="font-medium text-accent">Ready to Issue</p>
                        <p className="text-muted-foreground">
                          Clicking "Issue Bond" will register you as an issuer (if not already registered), create your bond listing, and record it on the Arc blockchain.
                          The bond will be available for subscription on the marketplace after the start date.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

              {/* Navigation Buttons */}
              <div className="flex justify-between gap-4 pt-6 border-t border-border/50">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  disabled={currentStep === 1 || isSubmitting}
                  className="bg-transparent hover:bg-accent/10"
                >
                  Back
                </Button>

                {currentStep < 4 ? (
                  <Button
                    onClick={handleNext}
                    className="bg-gradient-to-r from-accent to-primary hover:opacity-90 text-accent-foreground px-8"
                    disabled={!validateStep(currentStep)}
                  >
                    Next
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="bg-gradient-to-r from-accent to-primary hover:opacity-90 text-accent-foreground px-8"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Issuing Bond...
                      </>
                    ) : (
                      <>
                        Issue Bond
                        <CheckCircle2 className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          </div>
        </div>
      </div>
    </div>
    </>
  )
}

