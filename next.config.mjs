/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Force webpack mode to avoid Turbopack permission errors
  // Next.js 16.0.3 uses Turbopack by default, but we need webpack
  webpack: (config, { isServer }) => {
    // Ignore optional React Native dependencies (not needed for web)
    config.resolve.fallback = {
      ...config.resolve.fallback,
      '@react-native-async-storage/async-storage': false,
      'pino-pretty': false, // Optional dependency for pino (server-side only)
    }
    
    // Ignore optional pino-pretty on both client and server
    config.resolve.alias = {
      ...config.resolve.alias,
      'pino-pretty': false,
    }
    
    // Ignore these modules in webpack externals to suppress warnings
    config.externals = config.externals || []
    if (typeof config.externals === 'function') {
      const originalExternals = config.externals
      config.externals = [
        originalExternals,
        ({ request }, callback) => {
          if (request === 'pino-pretty') {
            return callback(null, 'commonjs ' + request)
          }
          callback()
        },
      ]
    }
    
    return config
  },
}

export default nextConfig
