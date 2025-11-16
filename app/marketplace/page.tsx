'use client'

import { TopBar } from '@/components/top-bar'
import { Marketplace } from '@/components/investor/marketplace'
import { Portfolio } from '@/components/investor/portfolio'
import { RightSidebar } from '@/components/right-sidebar'
import { RequireWallet } from '@/components/require-wallet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TrendingUp, Wallet } from 'lucide-react'

export default function MarketplacePage() {
  return (
    <div className="min-h-screen">
      <TopBar currentTab="marketplace" />
      <RequireWallet message="Connect your wallet to browse bonds and manage your portfolio">
      
      <Tabs defaultValue="marketplace" className="w-full">
        {/* Sub-navigation with Tabs */}
        <div className="sticky top-16 z-40 border-b border-border/40 bg-background/95 backdrop-blur">
          <div className="container mx-auto px-6">
            <div className="flex items-center h-14">
              <TabsList className="bg-transparent h-full p-0 gap-1">
                <TabsTrigger 
                  value="marketplace" 
                  className="gap-2 data-[state=active]:bg-secondary rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
                >
                  <TrendingUp className="w-4 h-4" />
                  Marketplace
                </TabsTrigger>
                <TabsTrigger 
                  value="portfolio" 
                  className="gap-2 data-[state=active]:bg-secondary rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
                >
                  <Wallet className="w-4 h-4" />
                  My Portfolio
                </TabsTrigger>
              </TabsList>
            </div>
          </div>
        </div>

        {/* Content Wrapper - Single main element that persists across tabs */}
        <main id="investor-main" className="container mx-auto px-6 py-8 pr-[420px] transition-[padding-right] duration-300">
          {/* Marketplace Tab */}
          <TabsContent value="marketplace" className="m-0">
            <Marketplace />
          </TabsContent>

          {/* Portfolio Tab */}
          <TabsContent value="portfolio" className="m-0">
            <Portfolio />
          </TabsContent>
        </main>
      </Tabs>

      <RightSidebar />
      </RequireWallet>
    </div>
  )
}
