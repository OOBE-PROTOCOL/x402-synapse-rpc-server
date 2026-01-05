/**
 * @fileoverview x402 v2 Protocol RPC Server for Oobe Protocol
 * 
 * Enterprise-grade Solana RPC server implementing the x402 v2 payment protocol specification.
 * This server provides 14 monetized Solana RPC methods protected by microtransaction payments
 * using the official Coinbase x402 libraries and the Bazaar Discovery extension.
 * 
 * @author Oobe Protocol Team
 * @version 2.0.0
 * @license MIT
 * 
 * @description
 * Key Features:
 * - x402 v2 Protocol: Official Coinbase implementation for HTTP resource monetization
 * - Automatic Discovery: Bazaar extension catalogs resources automatically on facilitators
 * - SVM Payment Scheme: Exact payment scheme for Solana blockchain (solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp)
 * - 14 RPC Methods: Complete Solana RPC coverage with granular pricing (getAccountInfo, getBalance, getBlock, etc.)
 * - Zero-Trust Payment Flow: PAYMENT header → facilitator verify → settle → PAYMENT-RESPONSE header
 * - Production-Ready: Helmet security, CORS support, request validation, structured logging
 * 
 * @see {@link https://github.com/coinbase/x402} Official x402 Protocol Repository
 * @see {@link https://x402.org} x402 Protocol Documentation
 * @see {@link https://facilitator.payai.network} PayAI Facilitator Service
 */

import express, { Express, Request, Response, NextFunction } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import dotenv from 'dotenv'
import { paymentMiddleware, x402ResourceServer } from '@x402/express'
import { registerExactSvmScheme } from '@x402/svm/exact/server'
import { HTTPFacilitatorClient } from '@x402/core/server'
import { bazaarResourceServerExtension, declareDiscoveryExtension } from '@x402/extensions/bazaar'
import { createLogger } from './logger'
import { RPCProxy } from './rpc-proxy'
import { RPC_METHODS } from './rpc-methods'
import { OUTPUT_SCHEMAS } from './output-schemas'

dotenv.config()

/**
 * Server port number for HTTP listener
 * @constant {number}
 * @default 3333
 */
const PORT = parseInt(process.env.PORT || '3333', 10)

/**
 * Public base URL where this server is accessible
 * Used for resource discovery and payment request generation
 * @constant {string}
 * @example 'https://x402.oobeprotocol.ai'
 */
const BASE_URL = process.env.BASE_URL || 'https://x402.oobeprotocol.ai'

/**
 * Solana wallet address of the merchant receiving payments
 * All x402 payments are settled to this address
 * @constant {string}
 * @example 'BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR'
 */
const MERCHANT_ADDRESS = process.env.MERCHANT_ADDRESS || 'BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR'

/**
 * URL of the x402 facilitator service
 * Facilitator handles payment verification, settlement, and resource discovery
 * @constant {string}
 * @see {@link https://facilitator.payai.network}
 */
const FACILITATOR_URL = process.env.FACILITATOR_URL || 'https://facilitator.payai.network'

/**
 * Upstream Solana RPC endpoint URL
 * This server proxies validated requests to this Synapse Gateway RPC nodes cluster
 * @constant {string}
 */
const RPC_URL = process.env.RPC_URL || ''

/**
 * Blockchain network identifier following CAIP-2 standard
 * Format: <blockchain>:<chain_id>
 * @constant {string}
 * @see {@link https://github.com/ChainAgnostic/CAIPs/blob/main/CAIPs/caip-2.md}
 * @example 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp' (Solana Mainnet-Beta)
 */
const NETWORK = 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp' as const // Solana Mainnet

/**
 * Winston logger instance for structured logging
 * Logs to console with colorized output and to files (error.log, combined.log)
 * @type {winston.Logger}
 */
const logger = createLogger()

/**
 * RPC proxy client for forwarding validated requests to upstream Solana node
 * Handles connection pooling, retries, timeouts, and error formatting
 * @type {RPCProxy}
 */
const rpcProxy = new RPCProxy(
  {
    url: RPC_URL,
    timeout: 60000, // 60 seconds for complex queries
    retries: 3, // Retry failed requests up to 3 times
  },
  logger,
)

/**
 * HTTP client for communicating with the x402 facilitator
 * Handles payment verification, settlement, and optional resource discovery
 * @type {HTTPFacilitatorClient}
 * @see {@link https://github.com/coinbase/x402/tree/main/packages/core#facilitator}
 */
const facilitatorClient = new HTTPFacilitatorClient({ url: FACILITATOR_URL })

/**
 * x402 Resource Server instance that manages payment-protected HTTP resources
 * Coordinates between Express routes, facilitator client, and payment schemes
 * @type {x402ResourceServer}
 */
const resourceServer = new x402ResourceServer(facilitatorClient)

/**
 * Register the SVM (Solana Virtual Machine) exact payment scheme
 * This enables Solana blockchain payments with exact USDC amounts
 * @function registerExactSvmScheme
 * @param {x402ResourceServer} resourceServer - The resource server to register the scheme on
 */
registerExactSvmScheme(resourceServer)

/**
 * Register Bazaar Discovery extension for automatic resource cataloging
 * The Bazaar extension allows facilitators to automatically discover and catalog
 * this server's resources when payments are processed, eliminating manual registration
 * @see {@link https://github.com/coinbase/x402/tree/main/packages/extensions/bazaar}
 */
resourceServer.registerExtension(bazaarResourceServerExtension)

/**
 * Express application instance
 * Configured with security middleware, CORS, JSON parsing, and HTTP logging
 * @type {Express}
 */
const app: Express = express()

// ============================================================================
// Security & Middleware Configuration
// ============================================================================

/**
 * Helmet middleware for HTTP security headers
 * Sets: X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security, etc.
 * @see {@link https://helmetjs.github.io/}
 */
app.use(helmet())

/**
 * CORS middleware for cross-origin resource sharing
 * Allows x402 clients from any origin to access payment-protected resources
 * @see {@link https://github.com/expressjs/cors}
 */
app.use(cors())

/**
 * JSON body parser with 10MB limit
 * Required for RPC requests containing large transaction data or account filters
 */
app.use(express.json({ limit: '10mb' }))

/**
 * Morgan HTTP request logger
 * Logs all HTTP requests in 'combined' Apache format to Winston logger
 * @see {@link https://github.com/expressjs/morgan}
 */
app.use(
  morgan('combined', {
    stream: {
      write: (message) => logger.http(message.trim()),
    },
  }),
)

// ============================================================================
// Route Configuration Builder
// ============================================================================

/**
 * Builds x402 route configuration for all RPC methods with payment requirements
 * 
 * This function dynamically generates a route map where each Solana RPC method
 * becomes a payment-protected HTTP endpoint. The configuration includes:
 * - Payment acceptance criteria (merchant address, price, network, scheme)
 * - Bazaar Discovery extension metadata for automatic cataloging
 * - JSON-RPC request/response schemas for validation
 * 
 * @returns {Record<string, any>} Route configuration object compatible with @x402/express paymentMiddleware
 * 
 * @example
 * {
 *   'POST /rpc/getAccountInfo': {
 *     accepts: {
 *       payTo: 'BiHdXQ...',
 *       scheme: 'exact',
 *       price: '$0.001',
 *       network: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp'
 *     },
 *     description: 'Returns account information for a given public key',
 *     mimeType: 'application/json',
 *     extensions: { ... }
 *   },
 *   // ... more routes
 * }
 * 
 * @see {@link RPC_METHODS} for the complete list of supported RPC methods
 * @see {@link declareDiscoveryExtension} for Bazaar extension configuration
 */
function buildRoutesConfig() {
  const routes: Record<string, any> = {}

  // Add each RPC method as a protected route
  for (const [methodName, methodConfig] of Object.entries(RPC_METHODS)) {
    const routeKey = `POST /rpc/${methodName}`
    
    // Configure payment acceptance criteria and discovery metadata
    routes[routeKey] = {
      /**
       * Payment acceptance configuration
       * Specifies how clients must pay to access this resource
       */
      accepts: {
        payTo: MERCHANT_ADDRESS, // Solana address receiving payment
        scheme: 'exact' as const, // Exact payment scheme (no fee estimation)
        price: `$${methodConfig.priceUSDC}`, // Price in USDC
        network: NETWORK, // Solana mainnet CAIP-2 identifier
      },
      /** Human-readable description of this RPC method */
      description: methodConfig.description,
      /** Response content type */
      mimeType: 'application/json',
      /**
       * Bazaar Discovery extension metadata
       * Allows facilitators to catalog this resource automatically
       */
      extensions: {
        ...declareDiscoveryExtension({
          /**
           * Example input showing how to call this method
           * Used by discovery crawlers and API documentation
           */
          input: {
            jsonrpc: '2.0',
            id: 1,
            method: methodName,
            params: [],
          },
          /**
           * JSON Schema for validating request body
           * Ensures clients send properly formatted JSON-RPC requests
           */
          inputSchema: {
            properties: {
              jsonrpc: { type: 'string', const: '2.0' },
              id: { type: ['string', 'number'] },
              method: { type: 'string', const: methodName },
              params: { type: 'array' },
            },
            required: ['jsonrpc', 'id', 'method'],
          },
          /**
           * Example output structure
           * Shows clients what response format to expect
           */
          output: {
            example: {
              jsonrpc: '2.0',
              id: 1,
              result: {},
            },
            /**
             * JSON Schema for response validation
             */
            schema: {
              properties: {
                jsonrpc: { type: 'string' },
                id: { type: ['string', 'number'] },
                result: { type: 'object' },
              },
            },
          },
        }),
      },
    }
  }

  return routes
}

// ============================================================================
// Public API Endpoints
// ============================================================================

/**
 * Health check endpoint for monitoring and load balancers
 * 
 * Returns service health status including:
 * - Overall health status (healthy/degraded)
 * - Upstream RPC node connectivity
 * - Facilitator configuration
 * - Current timestamp
 * 
 * @route GET /health
 * @returns {Object} Health status object
 * @returns {string} return.status - 'healthy' if RPC is accessible, 'degraded' otherwise
 * @returns {Object} return.services - Service connectivity status
 * @returns {boolean} return.services.rpc - Upstream RPC node health
 * @returns {string} return.services.facilitator - Facilitator URL
 * @returns {string} return.timestamp - ISO timestamp of health check
 * 
 * @example
 * // Response when healthy:
 * {
 *   "status": "healthy",
 *   "services": {
 *     "rpc": true,
 *     "facilitator": "https://facilitator.payai.network"
 *   },
 *   "timestamp": "2026-01-05T12:34:56.789Z"
 * }
 */
app.get('/health', async (_req, res) => {
  const rpcHealthy = await rpcProxy.healthCheck()

  res.json({
    status: rpcHealthy ? 'healthy' : 'degraded',
    services: {
      rpc: rpcHealthy,
      facilitator: FACILITATOR_URL,
    },
    timestamp: new Date().toISOString(),
  })
})

/**
 * x402 v1 Discovery Endpoint
 * 
 * Returns catalog of available x402-protected RPC methods in v1 format.
 * Used by facilitators to index available resources with proper outputSchema.
 * 
 * Response follows x402 v1 specification with items array and full outputSchema.
 * Each outputSchema contains:
 * - input: How to call the API (method, bodyType, bodyFields)
 * - output: What the API returns (Solana response structure)
 * 
 * @route GET /discovery
 * @returns {Object} Discovery response object
 * @returns {number} return.x402Version - x402 protocol version (1)
 * @returns {Array<Object>} return.items - List of discoverable resources
 * @returns {Object} return.pagination - Pagination metadata
 * 
 * @example
 * {
 *   "x402Version": 1,
 *   "items": [{
 *     "resource": "https://x402.oobeprotocol.ai/rpc/getAccountInfo",
 *     "type": "http",
 *     "x402Version": 1,
 *     "accepts": [{
 *       "scheme": "exact",
 *       "network": "solana",
 *       "maxAmountRequired": "1000",
 *       "outputSchema": {
 *         "input": { "type": "http", "method": "POST", "bodyType": "json", "bodyFields": {...} },
 *         "output": {...}
 *       },
 *       "payTo": "BiHdXQ...",
 *       "asset": "EPjFWdd..."
 *     }]
 *   }]
 * }
 */
app.get('/discovery', (_req, res) => {
  const items = Object.entries(RPC_METHODS).map(([methodName, methodConfig]) => {
    const resourceUrl = `${BASE_URL}/rpc/${methodName}`
    const priceInMicropennies = Math.floor(methodConfig.priceUSDC * 1_000_000)
    
    return {
      resource: resourceUrl,
      type: 'http',
      x402Version: 1,
      accepts: [
        {
          scheme: 'exact',
          network: 'solana',
          maxAmountRequired: priceInMicropennies.toString(),
          resource: resourceUrl,
          description: methodConfig.description,
          mimeType: 'application/json',
          outputSchema: OUTPUT_SCHEMAS[methodName as keyof typeof OUTPUT_SCHEMAS] || null,
          payTo: MERCHANT_ADDRESS,
          maxTimeoutSeconds: Math.floor(methodConfig.timeout / 1000),
          asset: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        },
      ],
      lastUpdated: new Date().toISOString(),
      metadata: {
        preferredX402Version: 2,
        supportedX402Versions: [1, 2],
      },
    }
  })

  res.json({
    x402Version: 1,
    items,
    pagination: {
      limit: items.length,
      offset: 0,
      total: items.length,
    },
  })
})

// ============================================================================
// x402 Payment Middleware
// ============================================================================

/**
 * Apply x402 payment middleware to protect all RPC method routes
 * 
 * This middleware intercepts requests to /rpc/* endpoints and:
 * 1. Checks for PAYMENT header in the request
 * 2. If missing, returns 402 with PAYMENT-REQUIRED header (base64-encoded payment spec)
 * 3. If present, verifies payment with facilitator
 * 4. If valid, settles payment and forwards request to route handler
 * 5. Returns response with PAYMENT-RESPONSE header (receipt)
 * 
 * @see {@link https://github.com/coinbase/x402/tree/main/packages/express#paymentmiddleware}
 */
app.use(paymentMiddleware(buildRoutesConfig(), resourceServer))

// ============================================================================
// RPC Method Handlers
// ============================================================================

/**
 * Dynamic RPC method endpoint handlers
 * 
 * Creates a POST endpoint for each Solana RPC method defined in RPC_METHODS.
 * Each handler:
 * 1. Validates the JSON-RPC request body using Zod schema
 * 2. Proxies the validated request to the upstream Solana RPC node
 * 3. Returns the RPC response or a formatted error
 * 
 * Note: These handlers are only called after successful payment verification
 * by the x402 payment middleware.
 * 
 * @route POST /rpc/:methodName
 * @param {Object} req.body - JSON-RPC 2.0 request object
 * @param {string} req.body.jsonrpc - Must be '2.0'
 * @param {string|number} req.body.id - Request identifier
 * @param {string} req.body.method - RPC method name
 * @param {Array} [req.body.params] - Method parameters
 * @returns {Object} JSON-RPC 2.0 response
 * @returns {string} return.jsonrpc - Always '2.0'
 * @returns {string|number} return.id - Matches request id
 * @returns {*} [return.result] - Successful result (if no error)
 * @returns {Object} [return.error] - Error object (if request failed)
 * @returns {number} return.error.code - JSON-RPC error code
 * @returns {string} return.error.message - Error message
 * @returns {*} [return.error.data] - Additional error data
 */
for (const [methodName, methodConfig] of Object.entries(RPC_METHODS)) {
  app.post(`/rpc/${methodName}`, async (req, res) => {
    try {
      // Validate RPC request body against method-specific Zod schema
      methodConfig.schema.parse(req.body)

      // Proxy validated request to upstream Solana RPC node
      const rpcResponse = await rpcProxy.call(methodName, req.body.params || [], req.body.id)

      res.json(rpcResponse)
    } catch (error: any) {
      logger.warn('Invalid RPC request', { error: error.message, method: methodName })
      
      // Return JSON-RPC error response
      res.status(400).json({
        jsonrpc: '2.0',
        id: req.body.id || null,
        error: {
          code: -32600,
          message: 'Invalid Request',
          data: error.message,
        },
      })
    }
  })
}

/**
 * Documentation endpoint providing comprehensive API information
 * 
 * Returns human-readable documentation about:
 * - Server capabilities and x402 version
 * - Merchant configuration (address, network, accepted assets)
 * - All available RPC methods with pricing
 * - Step-by-step usage instructions for x402 payment flow
 * - Endpoint URLs for discovery, health, and RPC methods
 * 
 * @route GET /docs
 * @returns {Object} Documentation object
 * @returns {string} return.title - Server title
 * @returns {string} return.version - Server version
 * @returns {string} return.description - Server description
 * @returns {number} return.x402Version - x402 protocol version
 * @returns {Object} return.merchant - Merchant configuration
 * @returns {string} return.facilitator - Facilitator URL
 * @returns {Object} return.endpoints - Important endpoint URLs
 * @returns {Array<Object>} return.methods - List of RPC methods with details
 * @returns {Object} return.usage - Step-by-step x402 usage instructions
 * 
 * @example
 * // Partial response:
 * {
 *   "title": "Oobe Protocol x402 RPC Server v2",
 *   "version": "2.0.0",
 *   "description": "Enterprise-grade Solana RPC endpoints protected by x402 v2 payment protocol",
 *   "x402Version": 2,
 *   "merchant": {
 *     "address": "BiHdXQ...",
 *     "network": "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
 *     "acceptedAsset": "USDC"
 *   },
 *   "usage": {
 *     "step1": "Make POST request to /rpc/{method} without PAYMENT header",
 *     "step2": "Receive 402 response with PAYMENT-REQUIRED header...",
 *     // ...
 *   }
 * }
 */
app.get('/docs', (_req, res) => {
  const documentation = {
    title: 'Oobe Protocol x402 RPC Server v2',
    version: '2.0.0',
    description: 'Enterprise-grade Solana RPC endpoints protected by x402 v2 payment protocol',
    x402Version: 2,
    merchant: {
      address: MERCHANT_ADDRESS,
      network: NETWORK,
      acceptedAsset: 'USDC',
    },
    facilitator: FACILITATOR_URL,
    endpoints: {
      discovery: `${BASE_URL}/discovery`,
      health: `${BASE_URL}/health`,
      rpc: `${BASE_URL}/rpc/{method}`,
    },
    methods: Object.entries(RPC_METHODS).map(([key, config]) => ({
      method: key,
      endpoint: `${BASE_URL}/rpc/${key}`,
      priceUSDC: config.priceUSDC,
      description: config.description,
      timeout: config.timeout,
    })),
    usage: {
      step1: 'Make POST request to /rpc/{method} without PAYMENT header',
      step2: 'Receive 402 response with PAYMENT-REQUIRED header containing base64-encoded payment requirements',
      step3: 'Create payment payload using x402 client SDK',
      step4: 'Retry request with PAYMENT header containing base64-encoded payment',
      step5: 'Receive RPC response with PAYMENT-RESPONSE header after payment verification and settlement',
    },
  }

  res.json(documentation)
})

// ============================================================================
// Error Handling
// ============================================================================

/**
 * Global error handler middleware
 * 
 * Catches any unhandled errors in route handlers and returns a proper
 * JSON error response while logging the full error details.
 * 
 * @param {Error} err - The error object
 * @param {Request} _req - Express request (unused)
 * @param {Response} res - Express response
 * @param {NextFunction} _next - Express next function (unused)
 */
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
  })

  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  })
})

// ============================================================================
// Server Initialization
// ============================================================================

/**
 * Start the HTTP server and log initialization details
 * 
 * Binds to the configured PORT and outputs:
 * - Server URL and port
 * - Merchant configuration (address, network, facilitator)
 * - RPC endpoint and method count
 * - Available endpoints (/health, /discovery, /docs)
 * - Automatic discovery status via Bazaar extension
 */
app.listen(PORT, () => {
  logger.info(`🚀 x402 v2 RPC Server listening on port ${PORT}`, {
    merchant: MERCHANT_ADDRESS,
    network: NETWORK,
    facilitator: FACILITATOR_URL,
    rpcUrl: RPC_URL,
    methods: Object.keys(RPC_METHODS).length,
  })

  logger.info('Available RPC methods:', {
    methods: Object.keys(RPC_METHODS),
  })

  logger.info('💡 Discovery endpoint available at /discovery')
  logger.info('📡 Merchant will be automatically discovered by facilitators via Bazaar extension')
  logger.info('📄 Documentation available at /docs')
})

export default app
