'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConnectWalletButtonReal } from './connect-wallet-real'
import { Wallet, Shield } from 'lucide-react'

interface RequireWalletProps {
  children: React.ReactNode
  message?: string
}

export function RequireWallet({ children, message }: RequireWalletProps) {
  const [mounted, setMounted] = useState(false)
  const { isConnected, address } = useAccount()

  // Prevent hydration mismatch by only rendering after mount
  useEffect(() => {
    setMounted(true)
  }, [])

  // Show loading state during SSR and initial mount
  if (!mounted) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  if (!isConnected || !address) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <Card className="glass-card max-w-md w-full">
          <CardHeader className="text-center">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl">Wallet Connection Required</CardTitle>
            <CardDescription className="text-base mt-2">
              {message || 'Please connect your wallet to access this page'}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <ConnectWalletButtonReal />
            <div className="pt-4 border-t border-border/40">
              <div className="flex items-start gap-3 text-left">
                <Shield className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium mb-1">Secure Connection</p>
                  <p className="text-xs text-muted-foreground">
                    Your wallet remains in your control. We never access your private keys.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}

