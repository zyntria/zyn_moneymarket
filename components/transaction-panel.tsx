'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle2, Loader2, AlertCircle, ExternalLink, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type TransactionStatus = 'signing' | 'broadcasting' | 'finalizing' | 'finalized' | 'failed'

interface TransactionPanelProps {
  isOpen: boolean
  onClose: () => void
  title: string
  status: TransactionStatus
  finalityTime?: number
  txHash?: string
  onSuccess?: () => void
}

export function TransactionPanel({
  isOpen,
  onClose,
  title,
  status,
  finalityTime = 0.34,
  txHash,
  onSuccess
}: TransactionPanelProps) {
  const [currentStatus, setCurrentStatus] = useState<TransactionStatus>(status)

  useEffect(() => {
    setCurrentStatus(status)
    
    if (status === 'finalized' && onSuccess) {
      const timer = setTimeout(() => {
        onSuccess()
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [status, onSuccess])

  if (!isOpen) return null

  const getStatusConfig = () => {
    switch (currentStatus) {
      case 'signing':
        return {
          icon: <Loader2 className="w-5 h-5 animate-spin text-primary" />,
          label: 'Waiting for wallet signature',
          color: 'text-primary'
        }
      case 'broadcasting':
        return {
          icon: <Loader2 className="w-5 h-5 animate-spin text-primary" />,
          label: 'Broadcasting to ARC',
          color: 'text-primary'
        }
      case 'finalizing':
        return {
          icon: <Loader2 className="w-5 h-5 animate-spin text-primary" />,
          label: 'Finalizing transaction',
          color: 'text-primary'
        }
      case 'finalized':
        return {
          icon: <CheckCircle2 className="w-5 h-5 text-primary" />,
          label: `Finalized in ${finalityTime}s`,
          color: 'text-primary'
        }
      case 'failed':
        return {
          icon: <AlertCircle className="w-5 h-5 text-destructive" />,
          label: 'Transaction failed',
          color: 'text-destructive'
        }
    }
  }

  const statusConfig = getStatusConfig()

  return (
    <div className="fixed bottom-6 right-6 z-50 w-96 animate-in slide-in-from-bottom-4">
      <Card className="glass-card glow-primary">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="text-xs mt-1">
                Transaction in progress
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 -mt-1"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status */}
          <div className="flex items-center gap-3">
            {statusConfig.icon}
            <div className="flex-1">
              <p className={cn("text-sm font-medium", statusConfig.color)}>
                {statusConfig.label}
              </p>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="space-y-2">
            <Step 
              label="Wallet signature" 
              status={currentStatus === 'signing' ? 'active' : currentStatus !== 'failed' ? 'complete' : 'inactive'} 
            />
            <Step 
              label="Broadcasting" 
              status={currentStatus === 'broadcasting' ? 'active' : ['finalizing', 'finalized'].includes(currentStatus) ? 'complete' : 'inactive'} 
            />
            <Step 
              label="Finalized" 
              status={currentStatus === 'finalized' ? 'complete' : currentStatus === 'finalizing' ? 'active' : 'inactive'} 
            />
          </div>

          {/* Transaction Hash */}
          {txHash && currentStatus === 'finalized' && (
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-between"
              asChild
            >
              <a href={`https://arcscan.io/tx/${txHash}`} target="_blank" rel="noopener noreferrer">
                View on ArcScan
                <ExternalLink className="w-3 h-3" />
              </a>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function Step({ 
  label, 
  status 
}: { 
  label: string
  status: 'inactive' | 'active' | 'complete'
}) {
  return (
    <div className="flex items-center gap-2">
      <div className={cn(
        "w-1.5 h-1.5 rounded-full transition-colors",
        status === 'complete' && "bg-primary",
        status === 'active' && "bg-primary animate-pulse",
        status === 'inactive' && "bg-muted-foreground/30"
      )} />
      <span className={cn(
        "text-xs transition-colors",
        status === 'complete' && "text-foreground",
        status === 'active' && "text-primary",
        status === 'inactive' && "text-muted-foreground"
      )}>
        {label}
      </span>
    </div>
  )
}
