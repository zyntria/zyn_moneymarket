'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Activity, Sparkles, Send, ChevronRight, ChevronLeft, Package, DollarSign, TrendingUp, Clock, Bell } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AiChatEnhanced } from './ai-chat-enhanced'

interface ActivityItem {
  id: string
  type: 'bond_issued' | 'subscription' | 'coupon_paid' | 'redemption'
  title: string
  description: string
  timestamp: string
  bondId?: string
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

const mockActivity: ActivityItem[] = [
  {
    id: '1',
    type: 'subscription',
    title: 'New Subscription',
    description: '5 units by 0xABCD... (NFT #7F2A9C)',
    timestamp: '2 min ago',
    bondId: 'BOND-001'
  },
  {
    id: '2',
    type: 'bond_issued',
    title: 'Bond Issued',
    description: 'Corporate Note Series A – 10,000 units @ 5.5%',
    timestamp: '1 hour ago',
    bondId: 'BOND-001'
  },
  {
    id: '3',
    type: 'coupon_paid',
    title: 'Coupon Paid',
    description: '0.05 USDC per unit to 4 holders',
    timestamp: '3 hours ago',
    bondId: 'BOND-004'
  },
  {
    id: '4',
    type: 'redemption',
    title: 'Redemption',
    description: '250 USDC to 0xEF12... for Growth Bond',
    timestamp: '5 hours ago',
    bondId: 'BOND-004'
  },
  {
    id: '5',
    type: 'subscription',
    title: 'New Subscription',
    description: '100 units by 0x9876...',
    timestamp: '6 hours ago',
    bondId: 'BOND-002'
  }
]

const mockMessages: Message[] = [
  {
    id: '1',
    role: 'assistant',
    content: 'Hello! I can help you understand bonds, calculate returns, or explain any transactions. What would you like to know?',
    timestamp: new Date().toISOString()
  }
]

export function RightSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(true) // Start collapsed by default
  const [messages, setMessages] = useState<Message[]>(mockMessages)
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [bonds, setBonds] = useState<any[]>([])
  const [activity, setActivity] = useState<ActivityItem[]>(mockActivity)
  const [lastActivityCount, setLastActivityCount] = useState(0)
  const [showNewBondNotification, setShowNewBondNotification] = useState(false)
  const [activeTab, setActiveTab] = useState<'activity' | 'ai'>('activity')
  const [lastBondIssueTime, setLastBondIssueTime] = useState<number>(0)

  // Load bonds for @ mentions
  useEffect(() => {
    const loadBonds = async () => {
      try {
        const response = await fetch('/api/bonds?status=listed&limit=50')
        const data = await response.json()
        if (data.success && data.data?.bonds) {
          const bondList = data.data.bonds.map((b: any) => ({
            id: b.bond_id,
            name: b.series_name,
            issuer: b.issuer_name || 'Unknown',
            apy: (b.coupon_rate_bps || 0) / 100,
            tenor: b.tenor_days || 0,
            currency: b.currency
          }))
          setBonds(bondList)
        }
      } catch (error) {
        console.error('Error loading bonds:', error)
      }
    }
    loadBonds()
  }, [])

  // Load activity from Railway API (investor-relevant only)
  useEffect(() => {
    const loadActivity = async () => {
      try {
        // Use same logic as lib/api.ts to determine API URL
        const getAPIBaseURL = () => {
          // Check environment variables (priority order)
          if (process.env.NEXT_PUBLIC_API_BASE_URL) {
            return process.env.NEXT_PUBLIC_API_BASE_URL
          }
          if (process.env.NEXT_PUBLIC_API_URL) {
            return process.env.NEXT_PUBLIC_API_URL
          }
          
          // Client-side: check if we're on localhost
          if (typeof window !== 'undefined') {
            const isLocalhost = window.location.hostname === 'localhost' || 
                               window.location.hostname === '127.0.0.1'
            if (isLocalhost) {
              return 'http://localhost:4000/v1'
            }
          }
          
          // Default to production (for SSR and production builds)
          return 'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1'
        }
        
        const API_URL = getAPIBaseURL()
        // Fetch investor-relevant events: new bonds issued + subscriptions + coupon payments + redemptions
        const response = await fetch(`${API_URL}/audit/logs?limit=50&action=Bond issued,Bond subscription,Coupon distribution,Redemption`)
        const data = await response.json()

        if (data.logs && data.logs.length > 0) {
          // Map audit logs to activity items
          const activityItems: ActivityItem[] = data.logs.map((log: any) => {
            // Determine event type from action field
            let eventType: 'bond_issued' | 'subscription' | 'coupon_paid' | 'redemption' = 'subscription'
            let title = log.action || 'Event'
            let description = ''
            
            if (log.action === 'Bond issued') {
              eventType = 'bond_issued'
              title = 'Bond Issued'
              const series = log.metadata?.series_name || 'New Bond'
              const units = log.metadata?.units_offered || 0
              const coupon = log.metadata?.coupon_rate_bps ? (log.metadata.coupon_rate_bps / 100) : 0
              description = `${series} – ${units} units @ ${coupon}%`
            } else if (log.action === 'Bond subscription') {
              eventType = 'subscription'
              title = 'New Subscription'
              const units = log.metadata?.units || 0
              const wallet = log.wallet_address?.slice(0, 6) + '...'
              const nft = log.metadata?.nft_token_ids?.[0] || 'Pending'
              description = `${units} units by ${wallet} (NFT ${nft})`
            } else if (log.action === 'Coupon distribution') {
              eventType = 'coupon_paid'
              title = 'Coupon Paid'
              const amount = log.amount || 0
              const holders = log.metadata?.holder_count || 0
              description = `${amount} ${log.currency} to ${holders} holders`
            } else if (log.action === 'Redemption') {
              eventType = 'redemption'
              title = 'Redemption'
              const amount = log.amount || 0
              const wallet = log.wallet_address?.slice(0, 6) + '...'
              description = `${amount} ${log.currency} to ${wallet}`
            }
            
            return {
              id: log.id,
              type: eventType,
              title,
              description,
              timestamp: formatTimestamp(log.timestamp),
              bondId: log.metadata?.bond_id
            }
          })
          setActivity(activityItems)
          console.log(`✅ Loaded ${activityItems.length} activity events from Railway API`)
          
          // Check if there's a new "Bond Issued" event - but only notify if issued within last 2 minutes
          const newBondEvent = activityItems.find(item => item.type === 'bond_issued')
          if (newBondEvent) {
            // Check if this bond was issued recently (within 2 minutes)
            let bondTimestamp: number
            try {
              // Get the ORIGINAL timestamp from the API (log object), not formatted timestamp
              // We need to find the original log to get its actual timestamp
              const originalLog = data.logs.find((log: any) => log.action === 'Bond issued')
              if (originalLog) {
                const rawTimestamp = originalLog.timestamp
                if (typeof rawTimestamp === 'string') {
                  bondTimestamp = new Date(rawTimestamp).getTime()
                } else if (typeof rawTimestamp === 'number') {
                  bondTimestamp = rawTimestamp
                } else {
                  bondTimestamp = 0
                }
              } else {
                bondTimestamp = 0
              }
            } catch (e) {
              console.warn('Failed to parse bond timestamp:', e)
              bondTimestamp = 0
            }
            
            const now = Date.now()
            const twoMinutesMs = 2 * 60 * 1000 // 2 minutes in milliseconds
            const timeSinceBond = now - bondTimestamp
            const isRecentBond = timeSinceBond > 0 && timeSinceBond < twoMinutesMs
            
            console.log(`📊 Bond found. Time since issue: ${timeSinceBond}ms, Recent: ${isRecentBond}, LastNotified: ${now - lastBondIssueTime}ms ago`)
            
            if (isRecentBond && (now - lastBondIssueTime) > twoMinutesMs) {
              // Only show notification if we haven't shown one in the last 2 minutes
              console.log('🔔 New bond issued RECENTLY! Showing notification...')
              setShowNewBondNotification(true)
              setLastBondIssueTime(now)
              setLastActivityCount(activityItems.length)
              
              // Auto-expand sidebar and KEEP on Activity tab to show new bond
              setTimeout(() => {
                setIsCollapsed(false)
                setActiveTab('activity') // Keep on activity tab to showcase new bond
                
                // Add AI message about the new bond
                const bondInfo = newBondEvent.description
                const aiMessage: Message = {
                  id: Date.now().toString(),
                  role: 'assistant',
                  content: `🎉 Exciting! A new bond just hit the marketplace:\n\n**${newBondEvent.title}**\n${bondInfo}\n\nWould you like to know more about this investment opportunity? I can help you calculate potential returns or explain the terms!`,
                  timestamp: new Date().toISOString()
                }
                setMessages(prev => [...prev, aiMessage])
              }, 300)
              
              // Auto-hide notification after 5 seconds so user can still use sidebar
              setTimeout(() => {
                setShowNewBondNotification(false)
              }, 5000)
            } else if (!isRecentBond && activityItems.length > lastActivityCount) {
              // Bond is old, but activity count increased - just update it
              setLastActivityCount(activityItems.length)
              console.log('📊 Bond found but not recent enough for notification (older than 2 min)')
            }
          }
        }
      } catch (error) {
        console.error('Error loading activity:', error)
        // Keep mock data as fallback
        console.log('Using mock activity data')
      }
    }

    loadActivity()
    // Poll every 5 seconds for updates (faster for demo)
    const interval = setInterval(loadActivity, 5000)
    return () => clearInterval(interval)
  }, [lastBondIssueTime, lastActivityCount])

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins} min ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  }

  // Update main content padding when sidebar collapses/expands
  useEffect(() => {
    // Target the persistent main element (works across tab switches)
    const main = document.getElementById('investor-main')
    if (main) {
      if (isCollapsed) {
        main.style.paddingRight = '1.5rem' // Same as px-6
      } else {
        main.style.paddingRight = '420px'
      }
    }
  }, [isCollapsed])

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date().toISOString()
    }

    setMessages(prev => [...prev, userMessage])
    const currentInput = inputValue
    setInputValue('')
    setIsTyping(true)

    try {
      // Call real AI endpoint
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: currentInput,
          context: {
            role: 'investor', // Could make this dynamic based on page
            wallet_balance: '1000.0', // Get from wagmi useBalance
            recent_activity: mockActivity.slice(0, 5)
          },
          bonds: mockActivity
            .filter(a => a.bondId)
            .map(a => ({
              id: a.bondId,
              name: a.title,
              issuer: 'Various',
              apy: 5.5,
              tenor: 7,
              currency: 'USDC'
            }))
        })
      })

      const data = await response.json()
      
      if (data.success) {
        const aiMessage: Message = {
          id: data.data.message_id,
          role: 'assistant',
          content: data.data.content,
          timestamp: data.data.timestamp
        }
        setMessages(prev => [...prev, aiMessage])
      } else {
        // Fallback to local response
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: getAIResponse(currentInput),
          timestamp: new Date().toISOString()
        }
        setMessages(prev => [...prev, aiMessage])
      }
    } catch (error) {
      console.error('AI error:', error)
      // Fallback to local response
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: getAIResponse(currentInput),
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, aiMessage])
    } finally {
      setIsTyping(false)
    }
  }

  const getAIResponse = (query: string): string => {
    const lowerQuery = query.toLowerCase()
    
    if (lowerQuery.includes('explain') || lowerQuery.includes('what is')) {
      return 'This bond is a short-term debt instrument issued on the ARC Network. When you subscribe, you receive an NFT certificate representing your ownership. At maturity, you\'ll receive your principal plus coupon payments automatically distributed to your wallet.'
    }
    
    if (lowerQuery.includes('how much') || lowerQuery.includes('earn') || lowerQuery.includes('return')) {
      return 'Based on a 5 USDC investment at 5.5% APY over 7 days, you would earn approximately 0.0053 USDC in coupon payments, for a total return of 5.0053 USDC at maturity.'
    }
    
    if (lowerQuery.includes('happened') || lowerQuery.includes('activity')) {
      return 'Your most recent activity shows a subscription to Corporate Note Series A for 500 units. The NFT certificate #7F2A9C has been issued to your wallet. The bond will mature in 5 days, at which point you can redeem for principal plus coupon.'
    }
    
    if (lowerQuery.includes('coupon') || lowerQuery.includes('obligation')) {
      return 'Your total coupon obligation across all active bonds is approximately $425.50 USDC, distributed to 247 unique investors. Coupons are paid automatically at maturity through smart contracts.'
    }
    
    return 'I can help you with information about bond terms, investment calculations, transaction history, or general questions about the platform. Feel free to ask anything specific!'
  }

  const handleQuickPrompt = (prompt: string) => {
    setInputValue(prompt)
  }

  return (
    <>
      {/* Toggle Button */}
      <Button
        variant="outline"
        size="icon"
        className={cn(
          "fixed top-[120px] z-40 transition-all glass-card hover:bg-secondary/50",
          isCollapsed ? "right-4" : "right-[364px]"
        )}
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? "Open sidebar" : "Close sidebar"}
      >
        {isCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </Button>

      {/* Sidebar */}
      <div
        className={cn(
          "fixed top-[120px] right-0 h-[calc(100vh-120px)] w-96 border-l border-border/40 bg-background/95 backdrop-blur transition-transform duration-300 z-30",
          isCollapsed && "translate-x-full"
        )}
      >
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'activity' | 'ai')} className="h-full flex flex-col">
          <div className="px-6 pt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="activity" className="gap-2 relative">
                <Activity className="w-4 h-4" />
                Activity
                {showNewBondNotification && (
                  <>
                    <span className="absolute top-0 right-0 w-3 h-3 bg-accent rounded-full animate-pulse" />
                    <span className="absolute top-0 right-0 w-3 h-3 bg-accent rounded-full opacity-30" />
                  </>
                )}
              </TabsTrigger>
              <TabsTrigger value="ai" className="gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                AI Assistant
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="activity" className="flex-1 px-6 pb-6 mt-4 overflow-hidden">
            <ScrollArea className="h-full pr-4">
              <div className="space-y-3">
                {activity.map((item) => (
                  <ActivityItemComponent key={item.id} item={item} />
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="ai" className="flex-1 flex flex-col overflow-hidden">
            <AiChatEnhanced bonds={bonds} context={{ role: 'investor' }} />
          </TabsContent>
        </Tabs>
      </div>
    </>
  )
}

function ActivityItemComponent({ item }: { item: ActivityItem }) {
  const isNewBond = item.type === 'bond_issued'
  
  const getIcon = () => {
    switch (item.type) {
      case 'bond_issued':
        return <Package className="w-4 h-4 text-primary" />
      case 'subscription':
        return <TrendingUp className="w-4 h-4 text-primary" />
      case 'coupon_paid':
        return <DollarSign className="w-4 h-4 text-primary" />
      case 'redemption':
        return <Bell className="w-4 h-4 text-foreground" />
    }
  }

  const getBgColor = () => {
    if (isNewBond) {
      return 'bg-accent/10 border border-accent/30 hover:bg-accent/15'
    }
    return 'hover:bg-secondary/30'
  }

  return (
    <div className={cn("flex gap-3 p-3 rounded-lg transition-colors cursor-pointer", getBgColor())}>
      <div className={cn(
        "flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0",
        isNewBond ? 'bg-accent/20' : 'bg-primary/10'
      )}>
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <p className={cn("font-semibold text-sm truncate", isNewBond && 'text-accent')}>
              {item.title}
            </p>
            {isNewBond && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-accent/20 text-accent">NEW</span>
            )}
          </div>
          <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
            {item.timestamp}
          </span>
        </div>
        <p className={cn("text-xs line-clamp-2 leading-relaxed", isNewBond ? 'text-accent/80' : 'text-muted-foreground')}>
          {item.description}
        </p>
      </div>
    </div>
  )
}
