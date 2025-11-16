#!/usr/bin/env node
/**
 * Database Seeding Script
 * Populates database with sample bonds, issuers, and subscriptions
 * Run with: node scripts/seed-db.js
 */

const { Pool } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function seedDatabase() {
  console.log('🌱 Seeding Zyn Bond Marketplace database...\n')
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  })

  try {
    // Clear existing data
    console.log('🗑️  Clearing existing data...')
    await pool.query('DELETE FROM subscriptions')
    await pool.query('DELETE FROM bonds')
    await pool.query('DELETE FROM issuers')
    await pool.query('DELETE FROM audit_logs')
    console.log('✅ Cleared\n')

    // Insert Issuers
    console.log('👔 Creating issuers...')
    await pool.query(`
      INSERT INTO issuers (issuer_id, wallet_address, legal_name, jurisdiction, contact_email, status, created_at)
      VALUES 
        ('issuer_001', '0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89', 'Acme Corporation', 'Singapore', 'treasury@acme.com', 'verified', NOW() - INTERVAL '10 days'),
        ('issuer_002', '0x9876543210ABCDEF9876543210ABCDEF987654', 'TechCorp Inc.', 'USA', 'cfo@techcorp.com', 'verified', NOW() - INTERVAL '8 days'),
        ('issuer_003', '0x3456789ABCDEF3456789ABCDEF3456789ABCDE', 'FinanceDAO', 'Cayman Islands', 'admin@financedao.org', 'verified', NOW() - INTERVAL '5 days'),
        ('issuer_004', '0xDEF1234567890ABCDEF1234567890ABCDEF1234', 'StartupLabs', 'Delaware', 'finance@startuplabs.io', 'verified', NOW() - INTERVAL '3 days'),
        ('issuer_005', '0x5678ABCDEF905678ABCDEF905678ABCDEF9056', 'Capital Partners', 'UK', 'ops@capitalpartners.co.uk', 'verified', NOW() - INTERVAL '1 day')
    `)
    console.log('✅ Created 5 issuers\n')

    // Insert Bonds
    console.log('💰 Creating bonds...')
    await pool.query(`
      INSERT INTO bonds (
        bond_id, issuer_id, issuer_wallet, series_name, currency,
        principal_per_unit, units_offered, units_subscribed, coupon_rate_bps,
        coupon_frequency, tenor_days, subscription_start, subscription_end,
        maturity_date, nft_contract, transferability, status, created_at
      )
      VALUES 
        -- Bond 1: Q1 2025 Working Capital (25% subscribed)
        (
          'bond_001', 'issuer_001', '0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89',
          'Q1 2025 Working Capital', 'USDC', 1.0, 100, 25, 500, 'BULLET', 7,
          NOW() - INTERVAL '2 days', NOW() + INTERVAL '5 days', NOW() + INTERVAL '12 days',
          '0x1111111111111111111111111111111111111111', 'RESTRICTED', 'listed',
          NOW() - INTERVAL '2 days'
        ),
        
        -- Bond 2: Expansion Series A (90% subscribed)
        (
          'bond_002', 'issuer_002', '0x9876543210ABCDEF9876543210ABCDEF987654',
          'Expansion Series A', 'USDC', 1.0, 200, 180, 450, 'BULLET', 180,
          NOW() - INTERVAL '5 days', NOW() + INTERVAL '25 days', NOW() + INTERVAL '175 days',
          '0x2222222222222222222222222222222222222222', 'RESTRICTED', 'listed',
          NOW() - INTERVAL '5 days'
        ),
        
        -- Bond 3: Infrastructure Bond 2025 (35% subscribed)
        (
          'bond_003', 'issuer_003', '0x3456789ABCDEF3456789ABCDEF3456789ABCDE',
          'Infrastructure Bond 2025', 'EURC', 1.0, 500, 175, 550, 'QUARTERLY', 365,
          NOW() - INTERVAL '3 days', NOW() + INTERVAL '27 days', NOW() + INTERVAL '362 days',
          '0x3333333333333333333333333333333333333333', 'RESTRICTED', 'listed',
          NOW() - INTERVAL '3 days'
        ),
        
        -- Bond 4: Growth Bond (30% subscribed)
        (
          'bond_004', 'issuer_004', '0xDEF1234567890ABCDEF1234567890ABCDEF1234',
          'Growth Bond', 'USDC', 1.0, 150, 45, 780, 'BULLET', 30,
          NOW() - INTERVAL '1 day', NOW() + INTERVAL '14 days', NOW() + INTERVAL '29 days',
          '0x4444444444444444444444444444444444444444', 'RESTRICTED', 'listed',
          NOW() - INTERVAL '1 day'
        ),
        
        -- Bond 5: Stable Yield (60% subscribed)
        (
          'bond_005', 'issuer_005', '0x5678ABCDEF905678ABCDEF905678ABCDEF9056',
          'Stable Yield', 'USDC', 1.0, 200, 120, 450, 'BULLET', 7,
          NOW() - INTERVAL '12 hours', NOW() + INTERVAL '6 days 12 hours', NOW() + INTERVAL '13 days 12 hours',
          '0x5555555555555555555555555555555555555555', 'RESTRICTED', 'listed',
          NOW() - INTERVAL '12 hours'
        ),
        
        -- Bond 6: Premium Note (70% subscribed)
        (
          'bond_006', 'issuer_003', '0x3456789ABCDEF3456789ABCDEF3456789ABCDE',
          'Premium Note', 'EURC', 1.0, 80, 56, 630, 'BULLET', 14,
          NOW() - INTERVAL '4 days', NOW() + INTERVAL '10 days', NOW() + INTERVAL '10 days',
          '0x6666666666666666666666666666666666666666', 'RESTRICTED', 'listed',
          NOW() - INTERVAL '4 days'
        )
    `)
    console.log('✅ Created 6 bonds\n')

    // Insert Sample Subscriptions
    console.log('📝 Creating sample subscriptions...')
    await pool.query(`
      INSERT INTO subscriptions (
        subscription_id, bond_id, investor_wallet, units, amount,
        nft_token_ids, tx_hash, status, subscribed_at
      )
      VALUES 
        -- Subscriptions for bond_001
        ('sub_001', 'bond_001', '0xABCDEF1234567890ABCDEF1234567890ABCDEF', 10, 10.0,
         ARRAY['12345','12346','12347','12348','12349','12350','12351','12352','12353','12354'],
         '0xabc123def456abc123def456abc123def456abc123def456abc123def456abc1', 'confirmed', NOW() - INTERVAL '1 day'),
        ('sub_002', 'bond_001', '0x1234567890ABCDEF1234567890ABCDEF123456', 15, 15.0,
         ARRAY['12355','12356','12357','12358','12359','12360','12361','12362','12363','12364','12365','12366','12367','12368','12369'],
         '0xdef456abc789def456abc789def456abc789def456abc789def456abc789de', 'confirmed', NOW() - INTERVAL '18 hours'),
        
        -- Subscriptions for bond_002
        ('sub_003', 'bond_002', '0xFEDCBA9876543210FEDCBA9876543210FEDCBA', 100, 100.0,
         ARRAY['22345','22346','22347'],
         '0x111222333111222333111222333111222333111222333111222333111222', 'confirmed', NOW() - INTERVAL '4 days'),
        ('sub_004', 'bond_002', '0x9999888877776666555544443333222211110000', 80, 80.0,
         ARRAY['22445','22446','22447'],
         '0x444555666444555666444555666444555666444555666444555666444555', 'confirmed', NOW() - INTERVAL '3 days'),
        
        -- Subscriptions for bond_003
        ('sub_005', 'bond_003', '0xABCDEF1234567890ABCDEF1234567890ABCDEF', 75, 75.0,
         ARRAY['33345','33346'],
         '0x777888999777888999777888999777888999777888999777888999777888', 'confirmed', NOW() - INTERVAL '2 days'),
        ('sub_006', 'bond_003', '0x1111222233334444555566667777888899990000', 100, 100.0,
         ARRAY['33445','33446'],
         '0xaaa111bbbaaa111bbbaaa111bbbaaa111bbbaaa111bbbaaa111bbbaaa111', 'confirmed', NOW() - INTERVAL '1 day')
    `)
    console.log('✅ Created 6 sample subscriptions\n')

    // Insert Activity Logs
    console.log('📊 Creating activity logs...')
    await pool.query(`
      INSERT INTO audit_logs (
        log_id, event_type, actor_wallet, target_entity_id, event_data, tx_hash, timestamp
      )
      VALUES 
        -- Bond issued events
        ('evt_001', 'bond_issued', '0x742d35F89Ac2e9F4aC75f89312bAc4fE542d89', 'bond_001',
         '{"title": "Bond Issued", "description": "Q1 2025 Working Capital - 100 units @ 5% APY", "bond_name": "Q1 2025 Working Capital"}'::jsonb,
         '0xb001001001001001001001001001001001001001001001001001001001', NOW() - INTERVAL '2 days'),
        
        ('evt_002', 'bond_issued', '0x9876543210ABCDEF9876543210ABCDEF987654', 'bond_002',
         '{"title": "Bond Issued", "description": "Expansion Series A - 200 units @ 4.5% APY", "bond_name": "Expansion Series A"}'::jsonb,
         '0xb002002002002002002002002002002002002002002002002002002002', NOW() - INTERVAL '5 days'),
        
        -- Subscription events
        ('evt_003', 'subscription', '0xABCDEF1234567890ABCDEF1234567890ABCDEF', 'bond_001',
         '{"title": "New Subscription", "description": "10 units by 0xABCD...CDEF (NFT #12345-12354)", "bond_name": "Q1 2025 Working Capital", "amount": "10.0", "currency": "USDC"}'::jsonb,
         '0xs001001001001001001001001001001001001001001001001001001001', NOW() - INTERVAL '1 day'),
        
        ('evt_004', 'subscription', '0x1234567890ABCDEF1234567890ABCDEF123456', 'bond_001',
         '{"title": "New Subscription", "description": "15 units by 0x1234...3456 (NFT #12355-12369)", "bond_name": "Q1 2025 Working Capital", "amount": "15.0", "currency": "USDC"}'::jsonb,
         '0xs002002002002002002002002002002002002002002002002002002002', NOW() - INTERVAL '18 hours'),
        
        ('evt_005', 'subscription', '0xFEDCBA9876543210FEDCBA9876543210FEDCBA', 'bond_002',
         '{"title": "New Subscription", "description": "100 units by 0xFEDC...DCBA", "bond_name": "Expansion Series A", "amount": "100.0", "currency": "USDC"}'::jsonb,
         '0xs003003003003003003003003003003003003003003003003003003003', NOW() - INTERVAL '4 days')
    `)
    console.log('✅ Created activity logs\n')

    // Show summary
    const issuersCount = await pool.query('SELECT COUNT(*) FROM issuers')
    const bondsCount = await pool.query('SELECT COUNT(*) FROM bonds')
    const subsCount = await pool.query('SELECT COUNT(*) FROM subscriptions')
    const logsCount = await pool.query('SELECT COUNT(*) FROM audit_logs')

    console.log('📊 Database Summary:')
    console.log(`   Issuers: ${issuersCount.rows[0].count}`)
    console.log(`   Bonds: ${bondsCount.rows[0].count}`)
    console.log(`   Subscriptions: ${subsCount.rows[0].count}`)
    console.log(`   Activity Logs: ${logsCount.rows[0].count}`)
    console.log('\n✅ Database seeded successfully! 🎉\n')
    console.log('You can now:')
    console.log('  - Browse 6 bonds in the marketplace')
    console.log('  - See 5 verified issuers')
    console.log('  - View subscription activity')
    console.log('  - Test AI with @ bond mentions\n')
    
    await pool.end()
    process.exit(0)
  } catch (error) {
    console.error('\n❌ Database seeding failed:')
    console.error(error.message)
    await pool.end()
    process.exit(1)
  }
}

seedDatabase()

