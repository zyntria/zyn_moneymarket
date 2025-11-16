import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
})

export async function POST(request: NextRequest) {
  try {
    const { message, context, bonds } = await request.json()

    // Build system prompt with context
    const systemPrompt = buildSystemPrompt(context, bonds)

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 400,
    })

    const aiResponse = completion.choices[0].message.content || 'I can help you with bond questions.'

    return NextResponse.json({
      success: true,
      data: {
        message_id: `msg_${Date.now()}`,
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date().toISOString(),
      },
    })
  } catch (error: any) {
    console.error('AI Chat error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to get AI response',
      },
      { status: 500 }
    )
  }
}

function buildSystemPrompt(context: any, bonds?: any[]): string {
  const role = context?.role || 'investor'
  const walletBalance = context?.wallet_balance || '0'
  
  let prompt = `You are Zyn AI, an expert assistant for institutional bond marketplace on ARC Network.

USER ROLE: ${role.toUpperCase()}
WALLET BALANCE: ${walletBalance} USDC

GUIDELINES:
- Use precise financial terminology
- Always show calculations when discussing returns
- Be concise but thorough (max 3-4 sentences)
- Use bullet points for clarity
- Format: Principal × APY × (Days/365) = Coupon
- Reference specific bond names when mentioned with @

`

  // Add bond context if provided
  if (bonds && bonds.length > 0) {
    prompt += `\nAVAILABLE BONDS:\n`
    bonds.forEach((bond: any) => {
      prompt += `- @${bond.id}: ${bond.name} (${bond.issuer}) - ${bond.apy}% APY, ${bond.tenor} days, ${bond.currency}\n`
    })
  }

  // Add current bond context if viewing specific bond
  if (context?.current_bond) {
    const bond = context.current_bond
    prompt += `\nCURRENTLY VIEWING:
Bond: ${bond.name} (@${bond.id})
Issuer: ${bond.issuer}
APY: ${bond.apy}%
Tenor: ${bond.tenor} days
Principal/Unit: ${bond.principal_per_unit} ${bond.currency}
Units Available: ${bond.units_offered - bond.units_subscribed} / ${bond.units_offered}
`
  }

  // Add position context if investor
  if (role === 'investor' && context?.positions && context.positions.length > 0) {
    prompt += `\nYOUR POSITIONS:\n`
    context.positions.forEach((pos: any) => {
      prompt += `- ${pos.bond_name}: ${pos.units} units (${pos.principal} ${pos.currency})\n`
    })
  }

  // Add recent activity if available
  if (context?.recent_activity && context.recent_activity.length > 0) {
    prompt += `\nRECENT ACTIVITY:\n`
    context.recent_activity.slice(0, 3).forEach((act: any) => {
      prompt += `- ${act.title}: ${act.description}\n`
    })
  }

  prompt += `\nFORMATTING RULES:
- Use **bold** for important terms (APY, Tenor, etc.)
- Use bullet points with - for lists
- Use \`code\` for bond IDs and amounts
- Use line breaks for readability
- Keep responses concise (max 150 words)

EXAMPLE RESPONSES:

Q: "How much will I earn if I invest 5 USDC in Q1 2025 Working Capital?"
A: "**Investment Analysis for Q1 2025 Working Capital:**

- **Principal:** 5 USDC
- **APY:** 5.0%
- **Tenor:** 7 days
- **Calculation:** \`5 × 0.05 × (7/365) = 0.0048 USDC\`
- **Total Return:** 5.0048 USDC at maturity

This is a **short-term, low-risk** bond with quick capital return."

Q: "Is Expansion Series A risky?"
A: "**Risk Assessment:**

- **Issuer:** TechCorp Inc (✓ verified)
- **Tenor:** 180 days (longer = moderate risk)
- **APY:** 4.5% (moderate yield)
- **Subscription:** 90% filled (strong demand)

**Overall:** Medium-low risk. Longer tenor requires more trust in issuer, but verification and strong demand are positive signals."

REMEMBER: 
- Use markdown formatting (bold, bullets, code)
- Calculate exact numbers in \`code blocks\`
- Reference specific bond names when mentioned
- Be professional and concise`

  return prompt
}

