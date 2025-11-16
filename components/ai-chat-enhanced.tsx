'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sparkles, Send } from 'lucide-react'
import { cn } from '@/lib/utils'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

interface Bond {
  id: string
  name: string
  issuer: string
  apy: number
  tenor: number
  currency: string
}

interface AiChatEnhancedProps {
  bonds?: Bond[]
  context?: any
}

export function AiChatEnhanced({ bonds = [], context }: AiChatEnhancedProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello! I can help you understand bonds, calculate returns, or explain transactions. Try mentioning a bond with @ to get specific information!',
      timestamp: new Date().toISOString()
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestions, setSuggestions] = useState<Bond[]>([])
  const [cursorPosition, setCursorPosition] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  // Detect @ mentions and show bond suggestions
  useEffect(() => {
    const lastAtIndex = inputValue.lastIndexOf('@', cursorPosition)
    
    if (lastAtIndex !== -1 && lastAtIndex < cursorPosition) {
      const query = inputValue.slice(lastAtIndex + 1, cursorPosition).toLowerCase()
      const filtered = bonds.filter(bond => 
        bond.id.toLowerCase().includes(query) ||
        bond.name.toLowerCase().includes(query) ||
        bond.issuer.toLowerCase().includes(query)
      )
      
      if (filtered.length > 0 && query.length > 0) {
        setSuggestions(filtered.slice(0, 5))
        setShowSuggestions(true)
      } else {
        setShowSuggestions(false)
      }
    } else {
      setShowSuggestions(false)
    }
  }, [inputValue, cursorPosition, bonds])

  const handleSelectBond = (bond: Bond) => {
    const lastAtIndex = inputValue.lastIndexOf('@', cursorPosition)
    const before = inputValue.slice(0, lastAtIndex)
    const after = inputValue.slice(cursorPosition)
    // Use bond name instead of ID for better readability
    const newValue = `${before}@"${bond.name}" ${after}`
    setInputValue(newValue)
    setShowSuggestions(false)
    setSuggestions([])
    inputRef.current?.focus()
  }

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
      // Extract mentioned bonds
      const mentionedBonds = bonds.filter(bond => 
        currentInput.includes(`@${bond.id}`)
      )

      // Call AI endpoint
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: currentInput,
          context: {
            ...context,
            mentioned_bonds: mentionedBonds
          },
          bonds: bonds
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
        throw new Error(data.error || 'AI request failed')
      }
    } catch (error: any) {
      console.error('AI error:', error)
      // Fallback response
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I can help you with bond questions. Try asking about yields, risks, or specific bonds!',
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, aiMessage])
    } finally {
      setIsTyping(false)
    }
  }

  const quickPrompts = [
    "Explain bonds to me",
    "Calculate returns for 5 USDC",
    "What are the risks?"
  ]

  return (
    <div className="flex flex-col h-full">
      {/* Context Badge */}
      <div className="px-6 pt-6 pb-3">
        <Badge variant="outline" className="bg-accent/10 text-accent border-accent/30 text-xs">
          <Sparkles className="w-3 h-3 mr-1" />
          {bonds.length} bonds available
        </Badge>
      </div>

      {/* Messages */}
      <div className="flex-1 px-6 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="space-y-4 pb-4 pr-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex gap-3",
                message.role === 'user' && "flex-row-reverse"
              )}
            >
              <div
                className={cn(
                  "flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0",
                  message.role === 'assistant' ? "bg-accent/20 glow-accent" : "bg-primary/20"
                )}
              >
                {message.role === 'assistant' ? (
                  <Sparkles className="w-4 h-4 text-accent" />
                ) : (
                  <span className="text-xs font-semibold">You</span>
                )}
              </div>
              <div
                className={cn(
                  "flex-1 p-3 rounded-lg text-sm leading-relaxed max-w-[85%] prose prose-sm prose-invert max-w-none",
                  message.role === 'assistant' 
                    ? "bg-muted/50 text-foreground prose-headings:text-foreground prose-strong:text-foreground prose-code:text-primary prose-pre:bg-background/50" 
                    : "bg-primary/10 text-foreground"
                )}
              >
                {message.role === 'assistant' ? (
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      ul: ({ children }) => <ul className="list-disc list-inside space-y-1 my-2">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 my-2">{children}</ol>,
                      li: ({ children }) => <li className="text-foreground">{children}</li>,
                      strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
                      em: ({ children }) => <em className="italic">{children}</em>,
                      code: ({ children }) => <code className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-xs font-mono">{children}</code>,
                      pre: ({ children }) => <pre className="p-2 rounded bg-background/50 overflow-x-auto my-2">{children}</pre>,
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                ) : (
                  message.content
                )}
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="flex gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 bg-accent/20">
                <Sparkles className="w-4 h-4 text-accent animate-pulse" />
              </div>
              <div className="flex-1 p-3 rounded-lg bg-muted/50 max-w-[85%]">
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            </div>
          )}
          </div>
        </ScrollArea>
      </div>

      {/* Quick Prompts */}
      {messages.length === 1 && (
        <div className="px-6 pb-3">
          <p className="text-xs text-muted-foreground mb-2 font-medium">Quick questions:</p>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                className="text-xs h-7 bg-muted/50 border-border/50 hover:bg-muted hover:text-accent"
                onClick={() => setInputValue(prompt)}
              >
                {prompt}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Bond Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="px-6 pb-2">
          <Card className="glass-card">
            <CardContent className="p-2">
              <p className="text-xs text-muted-foreground px-2 py-1">Select bond:</p>
              {suggestions.map((bond) => (
                <button
                  key={bond.id}
                  onClick={() => handleSelectBond(bond)}
                  className="w-full text-left px-2 py-2 rounded hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{bond.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{bond.issuer} • {bond.tenor}d • {bond.currency}</p>
                    </div>
                    <Badge variant="outline" className="text-xs text-primary">
                      {bond.apy}%
                    </Badge>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Input */}
      <div className="px-6 pb-6">
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder="Ask about bonds, returns, or transactions..."
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                setCursorPosition(e.target.selectionStart || 0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !showSuggestions) {
                  handleSendMessage()
                }
              }}
              onClick={(e) => setCursorPosition((e.target as HTMLInputElement).selectionStart || 0)}
              className="flex-1"
            />
            <Button
              size="icon"
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isTyping}
              className="glow-accent bg-accent hover:bg-accent/90"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          {bonds.length > 0 && (
            <p className="text-xs text-muted-foreground">
              💡 Type <kbd className="px-1.5 py-0.5 text-xs bg-muted rounded border border-border">@</kbd> to mention a bond
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

