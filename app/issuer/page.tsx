'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { TopBar } from '@/components/top-bar'
import { IssuerDashboard } from '@/components/issuer/issuer-dashboard'
import BondIssuanceFormIntegrated from '@/components/issuer/bond-issuance-form-integrated'
import { RequireWallet } from '@/components/require-wallet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LayoutDashboard, Plus, Users, BarChart3 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

function IssuerPageContent() {
  const searchParams = useSearchParams()
  const [activeTab, setActiveTab] = useState('dashboard')

  // Handle tab from URL query param (for redirects after bond issuance)
  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab && ['dashboard', 'issue', 'subscribers', 'analytics'].includes(tab)) {
      setActiveTab(tab)
    }
  }, [searchParams])

  return (
    <div className="min-h-screen">
      <TopBar currentTab="issuer" />
      <RequireWallet message="Connect your wallet to access the issuer dashboard and manage bonds">
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* Sub-navigation with Tabs */}
        <div className="sticky top-16 z-40 border-b border-border/40 bg-background/95 backdrop-blur">
          <div className="container mx-auto px-6">
            <div className="flex items-center justify-between h-14">
              <TabsList className="bg-transparent h-full p-0 gap-1">
                <TabsTrigger 
                  value="dashboard" 
                  className="gap-2 data-[state=active]:bg-secondary rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  My Bonds
                </TabsTrigger>
                <TabsTrigger 
                  value="issue" 
                  className="gap-2 data-[state=active]:bg-secondary rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
                >
                  <Plus className="w-4 h-4" />
                  Issue New Bond
                </TabsTrigger>
                <TabsTrigger 
                  value="subscribers" 
                  className="gap-2 data-[state=active]:bg-secondary rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
                >
                  <Users className="w-4 h-4" />
                  Subscribers
                </TabsTrigger>
                <TabsTrigger 
                  value="analytics" 
                  className="gap-2 data-[state=active]:bg-secondary rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
                >
                  <BarChart3 className="w-4 h-4" />
                  Analytics
                </TabsTrigger>
              </TabsList>
            </div>
          </div>
        </div>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="m-0">
          <main className="container mx-auto px-6 py-8">
            <IssuerDashboard onRegisterClick={() => setActiveTab('issue')} />
          </main>
        </TabsContent>

        {/* Issue Bond Tab */}
        <TabsContent value="issue" className="m-0">
          <BondIssuanceFormIntegrated />
        </TabsContent>

        {/* Subscribers Tab */}
        <TabsContent value="subscribers" className="m-0">
          <main className="container mx-auto px-6 py-8">
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-heading font-bold">All Subscribers</h1>
                <p className="text-muted-foreground mt-1">
                  View all investors across your bond issuances
                </p>
              </div>
              <Card className="glass-card">
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="font-medium mb-2">Subscriber Management</p>
                  <p className="text-sm">View all investors with their positions, NFT IDs, and subscription details</p>
                </CardContent>
              </Card>
            </div>
          </main>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="m-0">
          <main className="container mx-auto px-6 py-8">
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-heading font-bold">Analytics</h1>
                <p className="text-muted-foreground mt-1">
                  Track performance metrics and investor behavior
                </p>
              </div>
              <Card className="glass-card">
                <CardContent className="py-12 text-center text-muted-foreground">
                  <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="font-medium mb-2">Performance Analytics</p>
                  <p className="text-sm">Charts for subscription trends, coupon distribution, and investor demographics</p>
                </CardContent>
              </Card>
            </div>
          </main>
        </TabsContent>
      </Tabs>
      </RequireWallet>
    </div>
  )
}

export default function IssuerPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <IssuerPageContent />
    </Suspense>
  )
}
