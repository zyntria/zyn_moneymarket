"use client"

import { useState, useEffect } from 'react'
import { useAccount, useConnect, useDisconnect, useBalance } from 'wagmi'
import { injected } from 'wagmi/connectors'
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Wallet, Copy, LogOut, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { formatUnits } from 'viem'

export function ConnectWalletButtonReal() {
  const [mounted, setMounted] = useState(false)
  const { address, isConnected } = useAccount()
  const { connect } = useConnect()
  const { disconnect } = useDisconnect()
  const { data: balance } = useBalance({
    address,
  })

  // Prevent hydration errors by only rendering wallet info after mount
  useEffect(() => {
    setMounted(true)
  }, [])

  const handleConnect = async () => {
    try {
      connect({ connector: injected() })
      toast.success("Wallet connected!")
    } catch (error: any) {
      toast.error(error.message || "Failed to connect wallet")
    }
  }

  const handleDisconnect = () => {
    disconnect()
    toast.info("Wallet disconnected")
  }

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address)
      toast.success("Address copied!")
    }
  }

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const openInExplorer = () => {
    if (address) {
      window.open(`https://testnet.arcscan.app/address/${address}`, '_blank')
    }
  }

  // Show loading state until mounted to prevent hydration errors
  if (!mounted) {
    return (
      <Button
        disabled
        className="gap-2 bg-gradient-to-r from-accent to-primary opacity-50 h-10 px-4"
        size="sm"
      >
        <Wallet className="h-4 w-4" />
        Connect Wallet
      </Button>
    )
  }

  if (isConnected && address) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-accent/50 hover:bg-accent/10 h-10 px-4"
          >
            <Wallet className="h-4 w-4 text-accent" />
            <span className="font-mono text-sm">{formatAddress(address)}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Connected Wallet</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={copyAddress} className="gap-2">
            <Copy className="h-4 w-4" />
            Copy Address
          </DropdownMenuItem>
          <DropdownMenuItem onClick={openInExplorer} className="gap-2">
            <ExternalLink className="h-4 w-4" />
            View on ArcScan
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {balance && (
            <>
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Balance
              </DropdownMenuLabel>
              <DropdownMenuItem disabled className="gap-2">
                <span className="font-mono">
                  {formatUnits(balance.value, balance.decimals)} {balance.symbol}
                </span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem onClick={handleDisconnect} className="gap-2 text-red-500">
            <LogOut className="h-4 w-4" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <Button
      onClick={handleConnect}
      className="gap-2 bg-gradient-to-r from-accent to-primary hover:opacity-90 transition-opacity h-10 px-4"
      size="sm"
    >
      <Wallet className="h-4 w-4" />
      Connect Wallet
    </Button>
  )
}

