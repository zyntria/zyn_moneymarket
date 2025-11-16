import { TopBar } from '@/components/top-bar'
import { Portfolio } from '@/components/investor/portfolio'
import { RightSidebar } from '@/components/right-sidebar'

export default function PortfolioPage() {
  return (
    <div className="min-h-screen">
      <TopBar currentTab="portfolio" />
      <main className="container mx-auto px-6 py-8 pr-[420px]">
        <Portfolio />
      </main>
      <RightSidebar />
    </div>
  )
}
