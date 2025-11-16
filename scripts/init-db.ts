#!/usr/bin/env ts-node
/**
 * Database Initialization Script
 * Run with: npx ts-node scripts/init-db.ts
 */

import { initializeDatabase } from '../lib/db'

async function main() {
  console.log('🚀 Initializing Zyn Bond Marketplace database...\n')
  
  try {
    await initializeDatabase()
    console.log('\n✅ Database initialized successfully!')
    console.log('\nTables created:')
    console.log('  - issuers')
    console.log('  - bonds')
    console.log('  - subscriptions')
    console.log('  - audit_logs')
    console.log('\nIndexes created for performance')
    console.log('\nReady to use! 🎉')
    process.exit(0)
  } catch (error) {
    console.error('\n❌ Database initialization failed:')
    console.error(error)
    process.exit(1)
  }
}

main()

