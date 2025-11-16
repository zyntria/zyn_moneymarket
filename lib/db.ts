import { Pool } from 'pg'

// Singleton database connection
let pool: Pool | null = null

export function getDb(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false, // Neon requires SSL
      },
      max: 20, // Connection pool size
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    })

    pool.on('error', (err) => {
      console.error('Unexpected database error:', err)
    })
  }

  return pool
}

// Helper function to execute queries
export async function query(text: string, params?: any[]) {
  const db = getDb()
  const start = Date.now()
  
  try {
    const result = await db.query(text, params)
    const duration = Date.now() - start
    console.log('Query executed:', { text: text.substring(0, 100), duration, rows: result.rowCount })
    return result
  } catch (error) {
    console.error('Database query error:', error)
    throw error
  }
}

// Database initialization - creates tables if they don't exist
export async function initializeDatabase() {
  const db = getDb()

  try {
    // Create issuers table
    await db.query(`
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

    // Create bonds table
    await db.query(`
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

    // Create subscriptions table
    await db.query(`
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

    // Create audit_logs table
    await db.query(`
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

    // Create indexes
    await db.query('CREATE INDEX IF NOT EXISTS idx_bonds_status ON bonds(status)')
    await db.query('CREATE INDEX IF NOT EXISTS idx_bonds_issuer ON bonds(issuer_id)')
    await db.query('CREATE INDEX IF NOT EXISTS idx_subscriptions_investor ON subscriptions(investor_wallet)')
    await db.query('CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_wallet)')
    await db.query('CREATE INDEX IF NOT EXISTS idx_audit_time ON audit_logs(timestamp DESC)')

    console.log('✅ Database initialized successfully')
  } catch (error) {
    console.error('❌ Database initialization error:', error)
    throw error
  }
}

