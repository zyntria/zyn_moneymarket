#!/usr/bin/env node
/**
 * Database Initialization Script
 * Run with: node scripts/init-db.js
 */

const { Pool } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function initializeDatabase() {
  console.log('🚀 Initializing Zyn Bond Marketplace database...\n')
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  })

  try {
    // Create issuers table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS issuers (
        issuer_id VARCHAR(64) PRIMARY KEY,
        wallet_address VARCHAR(42) UNIQUE NOT NULL,
        legal_name VARCHAR(255) NOT NULL,
        jurisdiction VARCHAR(100),
        contact_email VARCHAR(255),
        status VARCHAR(20) DEFAULT 'verified',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `)
    console.log('✅ Created issuers table')

    // Create bonds table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bonds (
        bond_id VARCHAR(64) PRIMARY KEY,
        issuer_id VARCHAR(64) REFERENCES issuers(issuer_id),
        issuer_wallet VARCHAR(42) NOT NULL,
        series_name VARCHAR(255) NOT NULL,
        currency VARCHAR(10) NOT NULL,
        principal_per_unit DECIMAL(20, 6) NOT NULL,
        units_offered INTEGER NOT NULL,
        units_subscribed INTEGER DEFAULT 0,
        coupon_rate_bps INTEGER NOT NULL,
        coupon_frequency VARCHAR(20) NOT NULL,
        tenor_days INTEGER NOT NULL,
        subscription_start TIMESTAMP,
        subscription_end TIMESTAMP,
        maturity_date TIMESTAMP,
        nft_contract VARCHAR(42),
        transferability VARCHAR(20) DEFAULT 'RESTRICTED',
        status VARCHAR(20) DEFAULT 'listed',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `)
    console.log('✅ Created bonds table')

    // Create subscriptions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        subscription_id VARCHAR(64) PRIMARY KEY,
        bond_id VARCHAR(64) REFERENCES bonds(bond_id),
        investor_wallet VARCHAR(42) NOT NULL,
        units INTEGER NOT NULL,
        amount DECIMAL(20, 6) NOT NULL,
        nft_token_ids TEXT[],
        tx_hash VARCHAR(66),
        status VARCHAR(20) DEFAULT 'confirmed',
        subscribed_at TIMESTAMP DEFAULT NOW()
      )
    `)
    console.log('✅ Created subscriptions table')

    // Create audit_logs table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        log_id VARCHAR(64) PRIMARY KEY,
        event_type VARCHAR(50) NOT NULL,
        actor_wallet VARCHAR(42),
        target_entity_id VARCHAR(64),
        event_data JSONB,
        tx_hash VARCHAR(66),
        timestamp TIMESTAMP DEFAULT NOW()
      )
    `)
    console.log('✅ Created audit_logs table')

    // Create indexes
    await pool.query('CREATE INDEX IF NOT EXISTS idx_bonds_status ON bonds(status)')
    await pool.query('CREATE INDEX IF NOT EXISTS idx_bonds_issuer ON bonds(issuer_id)')
    await pool.query('CREATE INDEX IF NOT EXISTS idx_subscriptions_investor ON subscriptions(investor_wallet)')
    await pool.query('CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_wallet)')
    await pool.query('CREATE INDEX IF NOT EXISTS idx_audit_time ON audit_logs(timestamp DESC)')
    console.log('✅ Created indexes')

    console.log('\n✅ Database initialized successfully!')
    console.log('\nTables ready:')
    console.log('  - issuers')
    console.log('  - bonds')
    console.log('  - subscriptions')
    console.log('  - audit_logs')
    console.log('\nReady to use! 🎉\n')
    
    await pool.end()
    process.exit(0)
  } catch (error) {
    console.error('\n❌ Database initialization failed:')
    console.error(error.message)
    await pool.end()
    process.exit(1)
  }
}

initializeDatabase()

