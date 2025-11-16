/**
 * Test Script for Frontend APIs
 * Tests all API endpoints used in the frontend, especially subscribe
 * 
 * Run with: tsx test-frontend-apis.ts
 */

import fetch from 'node-fetch'

// Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 
                     process.env.NEXT_PUBLIC_API_URL || 
                     'https://arc-fx-infrastructure-api-production-31b7.up.railway.app/v1'
const TEST_WALLET = '0x93175587C8F2d8120c82B03BD105ACe3248E2941'

// Colors for console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
}

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logTest(name: string) {
  log(`\n${'='.repeat(60)}`, 'cyan')
  log(`🧪 Testing: ${name}`, 'cyan')
  log('='.repeat(60), 'cyan')
}

function logSuccess(message: string) {
  log(`✅ ${message}`, 'green')
}

function logError(message: string) {
  log(`❌ ${message}`, 'red')
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, 'blue')
}

function logWarning(message: string) {
  log(`⚠️  ${message}`, 'yellow')
}

interface TestResult {
  name: string
  passed: boolean
  error?: string
  details?: any
}

// ============================================================================
// TEST 1: GET /v1/yield/bonds (List Bonds)
// ============================================================================

async function testListBonds(): Promise<TestResult> {
  logTest('GET /v1/yield/bonds')

  try {
    logInfo('Fetching bonds list...')
    const response = await fetch(`${API_BASE_URL}/yield/bonds?status=listed&limit=10`)

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }))
      return {
        name: 'GET /v1/yield/bonds',
        passed: false,
        error: `HTTP ${response.status}: ${error.message || error.error || 'Unknown error'}`,
        details: error,
      }
    }

    const data = await response.json()
    const bonds = data.items || data.bonds || []

    logSuccess(`Found ${bonds.length} bond(s)`)
    if (bonds.length > 0) {
      logInfo(`First bond: ${bonds[0].bond_id} - ${bonds[0].series_name}`)
    }

    return {
      name: 'GET /v1/yield/bonds',
      passed: true,
      details: { count: bonds.length, firstBond: bonds[0]?.bond_id },
    }
  } catch (error: any) {
    return {
      name: 'GET /v1/yield/bonds',
      passed: false,
      error: error.message,
    }
  }
}

// ============================================================================
// TEST 2: GET /v1/yield/bonds/{bond_id} (Get Single Bond)
// ============================================================================

async function testGetBond(bondId: string): Promise<TestResult> {
  logTest(`GET /v1/yield/bonds/${bondId}`)

  try {
    logInfo(`Fetching bond details for ${bondId}...`)
    const response = await fetch(`${API_BASE_URL}/yield/bonds/${bondId}`)

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }))
      return {
        name: `GET /v1/yield/bonds/${bondId}`,
        passed: false,
        error: `HTTP ${response.status}: ${error.message || error.error || 'Unknown error'}`,
        details: error,
      }
    }

    const data = await response.json()
    logSuccess(`Bond found: ${data.series_name}`)
    logInfo(`Status: ${data.status}`)
    logInfo(`Units offered: ${data.units_offered}`)
    logInfo(`Units subscribed: ${data.units_subscribed || 0}`)

    return {
      name: `GET /v1/yield/bonds/${bondId}`,
      passed: true,
      details: { bond_id: data.bond_id, status: data.status },
    }
  } catch (error: any) {
    return {
      name: `GET /v1/yield/bonds/${bondId}`,
      passed: false,
      error: error.message,
    }
  }
}

// ============================================================================
// TEST 3: POST /v1/yield/bonds/{bond_id}/subscribe (SUBSCRIBE - CRITICAL)
// ============================================================================

async function testSubscribe(bondId: string): Promise<TestResult> {
  logTest(`POST /v1/yield/bonds/${bondId}/subscribe`)

  try {
    logInfo('Preparing subscription request...')
    
    const subscriptionData = {
      investor_wallet: TEST_WALLET,
      units: 1, // Start with 1 unit for testing
      payment_currency: 'USDC',
    }

    logInfo(`Subscribing to bond ${bondId}...`)
    logInfo(`Wallet: ${TEST_WALLET}`)
    logInfo(`Units: ${subscriptionData.units}`)
    logInfo(`Currency: ${subscriptionData.payment_currency}`)

    // Retry logic for network issues
    let response: any
    let responseData: any
    let lastError: any
    
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        if (attempt > 1) {
          logInfo(`Retry attempt ${attempt}/3...`)
          await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2s between retries
        }

        response = await fetch(`${API_BASE_URL}/yield/bonds/${bondId}/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subscriptionData),
          // Add timeout
          signal: AbortSignal.timeout(60000), // 60 second timeout
        })

        responseData = await response.json()
        break // Success, exit retry loop
      } catch (error: any) {
        lastError = error
        
        // Check if it's a retryable network error
        const isRetryable = 
          error.code === 'ECONNRESET' || 
          error.message?.includes('ECONNRESET') ||
          error.message?.includes('timeout') ||
          error.name === 'AbortError' ||
          error.message?.includes('network') ||
          error.message?.includes('ECONNREFUSED')

        if (isRetryable && attempt < 3) {
          logWarning(`Network error on attempt ${attempt}: ${error.message || error.code} - will retry`)
          continue // Retry
        } else if (attempt === 3) {
          // Final attempt failed
          throw error
        }
        // Continue to retry for other errors
      }
    }

    if (!response.ok) {
      return {
        name: `POST /v1/yield/bonds/${bondId}/subscribe`,
        passed: false,
        error: `HTTP ${response.status}: ${responseData.message || responseData.error || 'Unknown error'}`,
        details: responseData,
      }
    }

    logSuccess('Subscription successful!')
    logInfo(`Subscription ID: ${responseData.subscription_id}`)
    logInfo(`NFT Token IDs: ${responseData.nft_token_ids?.join(', ') || 'None'}`)
    logInfo(`Transaction Hash: ${responseData.tx_hash || 'Pending'}`)
    logInfo(`Amount Paid: ${responseData.amount_paid} ${responseData.currency}`)

    if (responseData.status === 'pending_confirmation') {
      logInfo('⚠️  Transaction is pending confirmation')
      logInfo(`ARCScan: ${responseData.arcscan_url}`)
    }

    return {
      name: `POST /v1/yield/bonds/${bondId}/subscribe`,
      passed: true,
      details: {
        subscription_id: responseData.subscription_id,
        nft_token_ids: responseData.nft_token_ids,
        tx_hash: responseData.tx_hash,
        status: responseData.status,
      },
    }
  } catch (error: any) {
    return {
      name: `POST /v1/yield/bonds/${bondId}/subscribe`,
      passed: false,
      error: error.message,
    }
  }
}

// ============================================================================
// TEST 4: GET /v1/yield/positions/{wallet} (Get Positions)
// ============================================================================

async function testGetPositions(): Promise<TestResult> {
  logTest(`GET /v1/yield/positions/${TEST_WALLET}`)

  try {
    logInfo(`Fetching positions for ${TEST_WALLET}...`)
    const response = await fetch(`${API_BASE_URL}/yield/positions/${TEST_WALLET}`)

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }))
      return {
        name: `GET /v1/yield/positions/${TEST_WALLET}`,
        passed: false,
        error: `HTTP ${response.status}: ${error.message || error.error || 'Unknown error'}`,
        details: error,
      }
    }

    const data = await response.json()
    logSuccess('Positions retrieved')
    logInfo(`Bonds: ${data.bonds?.length || 0}`)
    logInfo(`Total Value: ${data.total_value_usd || '0'} USD`)

    return {
      name: `GET /v1/yield/positions/${TEST_WALLET}`,
      passed: true,
      details: { bonds_count: data.bonds?.length || 0 },
    }
  } catch (error: any) {
    return {
      name: `GET /v1/yield/positions/${TEST_WALLET}`,
      passed: false,
      error: error.message,
    }
  }
}

// ============================================================================
// TEST 5: GET /v1/yield/stats (Platform Stats)
// ============================================================================

async function testGetStats(): Promise<TestResult> {
  logTest('GET /v1/yield/stats')

  try {
    logInfo('Fetching platform statistics...')
    const response = await fetch(`${API_BASE_URL}/yield/stats`)

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }))
      return {
        name: 'GET /v1/yield/stats',
        passed: false,
        error: `HTTP ${response.status}: ${error.message || error.error || 'Unknown error'}`,
        details: error,
      }
    }

    const data = await response.json()
    logSuccess('Stats retrieved')
    logInfo(`Total Bonds: ${data.total_bonds_issued || 0}`)
    logInfo(`Total Capital: ${data.total_capital_raised_usd || '0'} USD`)

    return {
      name: 'GET /v1/yield/stats',
      passed: true,
      details: data,
    }
  } catch (error: any) {
    return {
      name: 'GET /v1/yield/stats',
      passed: false,
      error: error.message,
    }
  }
}

// ============================================================================
// TEST 6: GET /api/activity (Frontend Activity Endpoint)
// ============================================================================

async function testActivityEndpoint(): Promise<TestResult> {
  logTest('GET /api/activity (Frontend)')

  try {
    // This would test the frontend endpoint, but we're testing backend directly
    // For now, test the backend audit logs endpoint
    logInfo('Testing backend audit logs (used by activity endpoint)...')
    const response = await fetch(`${API_BASE_URL}/audit/logs?limit=10`)

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }))
      return {
        name: 'GET /v1/audit/logs',
        passed: false,
        error: `HTTP ${response.status}: ${error.message || error.error || 'Unknown error'}`,
        details: error,
      }
    }

    const data = await response.json()
    logSuccess(`Found ${data.total || 0} audit logs`)
    logInfo(`Logs returned: ${data.logs?.length || 0}`)

    return {
      name: 'GET /v1/audit/logs',
      passed: true,
      details: { total: data.total, logs_returned: data.logs?.length },
    }
  } catch (error: any) {
    return {
      name: 'GET /v1/audit/logs',
      passed: false,
      error: error.message,
    }
  }
}

// ============================================================================
// TEST 7: POST /v1/yield/issuer/register (Issuer Registration)
// ============================================================================

async function testRegisterIssuer(): Promise<TestResult> {
  logTest('POST /v1/yield/issuer/register')

  try {
    logInfo('Registering test issuer...')
    const issuerData = {
      issuer_wallet: TEST_WALLET,
      legal_name: 'Test Issuer Inc.',
      jurisdiction: 'US',
      contact_email: 'test@example.com',
      claimed_brand_name: 'Test Brand',
    }

    const response = await fetch(`${API_BASE_URL}/yield/issuer/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(issuerData),
    })

    const data = await response.json()

    if (!response.ok) {
      // If already registered, that's OK
      if (data.message?.includes('already registered') || data.error?.includes('already')) {
        logInfo('Issuer already registered (this is OK)')
        return {
          name: 'POST /v1/yield/issuer/register',
          passed: true,
          details: { already_registered: true },
        }
      }

      return {
        name: 'POST /v1/yield/issuer/register',
        passed: false,
        error: `HTTP ${response.status}: ${data.message || data.error || 'Unknown error'}`,
        details: data,
      }
    }

    logSuccess(`Issuer registered: ${data.issuer_id}`)
    return {
      name: 'POST /v1/yield/issuer/register',
      passed: true,
      details: { issuer_id: data.issuer_id },
    }
  } catch (error: any) {
    return {
      name: 'POST /v1/yield/issuer/register',
      passed: false,
      error: error.message,
    }
  }
}

// ============================================================================
// MAIN TEST RUNNER
// ============================================================================

async function runAllTests() {
  log('\n' + '='.repeat(60), 'cyan')
  log('🚀 Frontend API Test Suite', 'cyan')
  log('='.repeat(60), 'cyan')
  log(`API Base URL: ${API_BASE_URL}`, 'blue')
  log(`Test Wallet: ${TEST_WALLET}`, 'blue')

  const results: TestResult[] = []

  // Test 1: List bonds (to get a bond ID for subscription test)
  const listResult = await testListBonds()
  results.push(listResult)

  let testBondId: string | null = null
  if (listResult.passed && listResult.details?.firstBond) {
    testBondId = listResult.details.firstBond
  } else {
    // Try a known bond ID
    testBondId = 'BOND_FINAL_COMPLETE_001'
    logInfo(`Using fallback bond ID: ${testBondId}`)
  }

  // Test 2: Get single bond
  if (testBondId) {
    results.push(await testGetBond(testBondId))
  }

  // Test 3: Subscribe (CRITICAL TEST)
  if (testBondId) {
    log('\n⚠️  CRITICAL TEST: Subscription', 'yellow')
    results.push(await testSubscribe(testBondId))
  }

  // Test 4: Get positions
  results.push(await testGetPositions())

  // Test 5: Get stats
  results.push(await testGetStats())

  // Test 6: Activity/audit logs
  results.push(await testActivityEndpoint())

  // Test 7: Register issuer
  results.push(await testRegisterIssuer())

  // Summary
  log('\n' + '='.repeat(60), 'cyan')
  log('📊 Test Summary', 'cyan')
  log('='.repeat(60), 'cyan')

  const passed = results.filter((r) => r.passed).length
  const failed = results.filter((r) => !r.passed).length

  results.forEach((result) => {
    if (result.passed) {
      logSuccess(`${result.name}`)
    } else {
      logError(`${result.name}`)
      if (result.error) {
        log(`   Error: ${result.error}`, 'red')
      }
    }
  })

  log('\n' + '='.repeat(60), 'cyan')
  log(`✅ Passed: ${passed}`, 'green')
  log(`❌ Failed: ${failed}`, failed > 0 ? 'red' : 'green')
  log('='.repeat(60), 'cyan')

  // Special attention to subscribe test
  const subscribeTest = results.find((r) => r.name.includes('subscribe'))
  if (subscribeTest) {
    log('\n' + '='.repeat(60), 'cyan')
    log('🎯 Subscribe Test Result', 'cyan')
    log('='.repeat(60), 'cyan')
    if (subscribeTest.passed) {
      logSuccess('✅ Subscribe endpoint is working!')
      if (subscribeTest.details) {
        logInfo(`Subscription ID: ${subscribeTest.details.subscription_id}`)
        logInfo(`NFT Token IDs: ${subscribeTest.details.nft_token_ids?.join(', ') || 'None'}`)
        logInfo(`TX Hash: ${subscribeTest.details.tx_hash || 'Pending'}`)
      }
    } else {
      logError('❌ Subscribe endpoint failed!')
      logError(`Error: ${subscribeTest.error}`)
      log('\n⚠️  This is a critical issue - subscription will not work in frontend!', 'yellow')
    }
  }

  if (failed > 0) {
    log('\n⚠️  Some tests failed. Check the errors above.', 'yellow')
    process.exit(1)
  } else {
    log('\n🎉 All tests passed! Frontend APIs are ready.', 'green')
    process.exit(0)
  }
}

// Run tests
runAllTests().catch((error) => {
  logError(`Fatal error: ${error.message}`)
  console.error(error)
  process.exit(1)
})

