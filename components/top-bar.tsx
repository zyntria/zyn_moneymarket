'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { User, ChevronDown } from 'lucide-react'
import { ConnectWalletButtonReal } from '@/components/connect-wallet-real'

interface TopBarProps {
  currentTab?: 'issuer' | 'marketplace' | 'portfolio'
}

export function TopBar({ currentTab }: TopBarProps) {
  const router = useRouter()
  const [userRole, setUserRole] = useState<'issuer' | 'investor'>(
    currentTab === 'issuer' ? 'issuer' : 'investor'
  )

  const handleRoleSwitch = () => {
    const newRole = userRole === 'issuer' ? 'investor' : 'issuer'
    setUserRole(newRole)
    // Redirect based on new role
    if (newRole === 'issuer') {
      router.push('/issuer')
    } else {
      router.push('/marketplace')
    }
  }

  return (
    <div className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center px-6">
        {/* Left: Logo */}
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary">
              <span className="text-primary-foreground font-bold text-lg">Z</span>
            </div>
            <span className="font-heading font-semibold text-xl">Zyn</span>
          </Link>
          <Badge variant="outline" className="ml-2 border-primary/30 text-primary text-xs">
            on ARC Network
          </Badge>
        </div>

        {/* Center: Navigation */}
        <nav className="flex items-center gap-1 ml-12">
          {userRole === 'issuer' ? (
            // Issuer Mode - Link back to issuer portal
            <Link href="/issuer">
              <Button 
                variant={currentTab === 'issuer' ? 'secondary' : 'ghost'}
                className="text-sm"
              >
                Issuer Portal
              </Button>
            </Link>
          ) : (
            // Investor Mode - Link to investor portal (marketplace is default)
            <Link href="/marketplace">
              <Button 
                variant={currentTab === 'marketplace' || currentTab === 'portfolio' ? 'secondary' : 'ghost'}
                className="text-sm"
              >
                Investor Portal
              </Button>
            </Link>
          )}
        </nav>

        {/* Right: Wallet & Role Switch */}
        <div className="ml-auto flex items-center gap-3">
          {/* Network Indicator */}
          <Badge variant="outline" className="border-primary/50 bg-primary/10 text-primary">
            <div className="w-2 h-2 rounded-full bg-primary mr-2 animate-pulse" />
            ARC Testnet
          </Badge>

          {/* Role Switcher (when connected) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2">
                <User className="w-4 h-4" />
                {userRole === 'issuer' ? 'Issuer' : 'Investor'}
                <ChevronDown className="w-4 h-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleRoleSwitch}>
                Switch to {userRole === 'issuer' ? 'Investor' : 'Issuer'} Mode
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Real Wallet Connection */}
          <ConnectWalletButtonReal />
        </div>
      </div>
    </div>
  )
}
