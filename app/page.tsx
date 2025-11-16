'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, Briefcase, ArrowRight, Shield, Zap, Globe } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Animated background gradients */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/20 rounded-full blur-3xl animate-pulse" 
             style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-accent/20 rounded-full blur-3xl animate-pulse" 
             style={{ animationDuration: '6s', animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/10 rounded-full blur-3xl" />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 border-b border-border/20 bg-background/40 backdrop-blur">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-gradient-to-br from-primary to-accent glow-primary">
              <span className="text-primary-foreground font-bold text-xl">Z</span>
            </div>
            <span className="font-heading font-bold text-2xl">Zyn</span>
          </div>
          <Badge variant="outline" className="border-primary/50 bg-primary/10 text-primary">
            <div className="w-2 h-2 rounded-full bg-primary mr-2 animate-pulse" />
            ARC Network
          </Badge>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative z-10 container mx-auto px-6">
        <div className="min-h-[80vh] flex flex-col items-center justify-center text-center">
          {/* Main Headline */}
          <div className="max-w-5xl mx-auto space-y-8 mb-16">
            <Badge variant="outline" className="border-primary/50 bg-primary/10 text-primary mb-4">
              Institutional Fixed Income • On-Chain
            </Badge>
            
            <h1 className="text-7xl font-heading font-bold tracking-tight leading-tight">
              <span className="block mb-2">Tokenized Bonds</span>
              <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                for the Modern Era
              </span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Issue and invest in compliant, institutional-grade debt instruments on ARC Network
            </p>
          </div>

          {/* CTA Cards */}
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl w-full">
            {/* Investor Card */}
            <Link href="/marketplace" className="group">
              <Card className="glass-card border-primary/30 hover:border-primary/60 transition-all h-full cursor-pointer relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <CardContent className="relative p-6 space-y-5">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <TrendingUp className="w-7 h-7 text-primary" />
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-2xl font-heading font-bold">Invest</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Institutional bonds • NFT certificates • Instant settlement
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-primary font-medium group-hover:gap-4 transition-all">
                    Browse Marketplace
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* Issuer Card */}
            <Link href="/issuer" className="group">
              <Card className="glass-card border-accent/30 hover:border-accent/60 transition-all h-full cursor-pointer relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <CardContent className="relative p-6 space-y-5">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Briefcase className="w-7 h-7 text-accent" />
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-2xl font-heading font-bold">Issue</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Compliant issuance • Smart distribution • Real-time tracking
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-accent font-medium group-hover:gap-4 transition-all">
                    Issuer Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Trust Indicators */}
          <div className="grid grid-cols-3 gap-8 max-w-3xl w-full mt-20 pt-12 border-t border-border/20">
            <div className="text-center space-y-2">
              <Shield className="w-8 h-8 text-primary mx-auto" />
              <p className="text-sm font-medium">Compliant</p>
              <p className="text-xs text-muted-foreground">KYC/AML Built-in</p>
            </div>
            <div className="text-center space-y-2">
              <Zap className="w-8 h-8 text-primary mx-auto" />
              <p className="text-sm font-medium">Instant</p>
              <p className="text-xs text-muted-foreground">On-Chain Settlement</p>
            </div>
            <div className="text-center space-y-2">
              <Globe className="w-8 h-8 text-primary mx-auto" />
              <p className="text-sm font-medium">Multi-Chain</p>
              <p className="text-xs text-muted-foreground">8+ Networks</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 border-t border-border/20 bg-background/40 backdrop-blur">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <p>© 2025 Zyn. Built on ARC Network.</p>
            <div className="flex items-center gap-4">
              <a href="#" className="hover:text-primary transition-colors">Docs</a>
              <a href="#" className="hover:text-primary transition-colors">API</a>
              <a href="#" className="hover:text-primary transition-colors">Support</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
