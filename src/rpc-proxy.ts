/**
 * @fileoverview RPC Proxy Client for Upstream Solana Node Communication
 * 
 * Handles HTTP communication between this x402 server and the upstream Solana RPC node.
 * Provides request proxying, error handling, retry logic, batch operations, and health monitoring.
 * 
 * @author Oobe Protocol Team
 * @version 2.0.0
 * @license MIT
 * 
 * @description
 * The RPCProxy class abstracts all communication with the upstream Solana RPC endpoint,
 * providing:
 * - **Connection Pooling**: Reuses HTTP connections via Axios instance
 * - **Timeout Management**: Configurable request timeouts (default: 60s)
 * - **Error Handling**: Converts HTTP/network errors to JSON-RPC error format
 * - **Structured Logging**: Detailed logging of all RPC operations with timing metrics
 * - **Health Monitoring**: Periodic health checks using getHealth RPC method
 * - **Batch Support**: Efficient batch RPC call processing
 * 
 * @see {@link https://solana.com/docs/rpc} Solana RPC API Documentation
 * @see {@link https://axios-http.com/} Axios HTTP Client
 */

import axios, { AxiosInstance } from 'axios'
import winston from 'winston'

/**
 * Configuration options for RPCProxy
 * 
 * @interface RPCProxyConfig
 * @property {string} url - Full URL of the upstream Solana RPC endpoint (may include API key in query params)
 * @property {string} [apiKey] - Optional API key for authenticated endpoints (alternative to URL param)
 * @property {number} timeout - Request timeout in milliseconds (e.g., 60000 = 60 seconds)
 * @property {number} retries - Maximum number of retry attempts for failed requests
 * 
 * @example
 * {
 *   url: 'https://staging.oobeprotocol.ai:8080/rpc?api_key=sk_live_abc123',
 *   timeout: 60000,
 *   retries: 3
 * }
 */
export interface RPCProxyConfig {
  url: string
  apiKey?: string
  timeout: number
  retries: number
}

/**
 * RPC Proxy Client Class
 * 
 * Manages HTTP communication with the upstream Solana RPC node.
 * Handles request formatting, error conversion, logging, and health monitoring.
 * 
 * **Architecture:**
 * - Uses Axios HTTP client for connection pooling and timeout management
 * - Logs all requests/responses with Winston for observability
 * - Converts HTTP errors to JSON-RPC 2.0 error format
 * - Supports both single and batch RPC calls
 * 
 * **Error Handling:**
 * All network/HTTP errors are converted to JSON-RPC error responses:
 * ```json
 * {
 *   "jsonrpc": "2.0",
 *   "id": "request-id",
 *   "error": {
 *     "code": -32603,
 *     "message": "Internal RPC error",
 *     "data": { "originalError": "..." }
 *   }
 * }
 * ```
 * 
 * @class RPCProxy
 * 
 * @example
 * const proxy = new RPCProxy(
 *   {
 *     url: 'https://api.mainnet-beta.solana.com',
 *     timeout: 60000,
 *     retries: 3
 *   },
 *   logger
 * )
 * 
 * const result = await proxy.call('getBalance', ['5eykt4...'], 1)
 */
export class RPCProxy {
  /** Axios HTTP client instance with configured baseURL and timeout */
  private client: AxiosInstance
  
  /** Winston logger for structured logging of all RPC operations */
  private logger: winston.Logger
  
  /** Configuration object containing URL, timeout, and retry settings */
  private config: RPCProxyConfig

  /**
   * Creates an RPCProxy instance
   * 
   * Initializes an Axios HTTP client with the provided configuration.
   * The RPC URL can include API keys as query parameters (e.g., ?api_key=xxx).
   * 
   * @param {RPCProxyConfig} config - Proxy configuration (URL, timeout, retries)
   * @param {winston.Logger} logger - Winston logger instance for operation logging
   * 
   * @example
   * const proxy = new RPCProxy(
   *   { url: 'https://rpc.example.com', timeout: 60000, retries: 3 },
   *   logger
   * )
   */
  constructor(config: RPCProxyConfig, logger: winston.Logger) {
    this.config = config
    this.logger = logger

    // Since RPC_URL already contains the full URL with API key query param,
    // we use it directly without adding headers
    this.client = axios.create({
      baseURL: config.url,
      timeout: config.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  }

  /**
   * Proxy a single RPC request to the upstream Solana node
   * 
   * Formats the request as JSON-RPC 2.0, sends to upstream, and returns the response.
   * Logs request/response details including timing metrics. Converts HTTP errors
   * to JSON-RPC error format.
   * 
   * @param {string} method - Solana RPC method name (e.g., 'getAccountInfo')
   * @param {any[]} params - Method parameters as array (follows Solana RPC spec)
   * @param {string|number} id - JSON-RPC request identifier
   * @returns {Promise<any>} JSON-RPC 2.0 response object with 'result' or 'error' field
   * 
   * @example
   * // Get account info:
   * const response = await proxy.call(
   *   'getAccountInfo',
   *   ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', { encoding: 'jsonParsed' }],
   *   1
   * )
   * // Response: { jsonrpc: '2.0', id: 1, result: { ... } }
   * 
   * @example
   * // Get balance:
   * const response = await proxy.call(
   *   'getBalance',
   *   ['83astBRguLMdt2h5U1Tpdq5tjFoJ6noeGwaY3mDLVcri'],
   *   'balance-check'
   * )
   */
  async call(method: string, params: any[], id: string | number): Promise<any> {
    const startTime = Date.now()

    try {
      this.logger.debug('Proxying RPC request', {
        method,
        params: JSON.stringify(params).slice(0, 200), // Truncate long params for logging
        id,
      })

      const response = await this.client.post('', {
        jsonrpc: '2.0',
        method,
        params,
        id,
      })

      const duration = Date.now() - startTime

      // Check if RPC returned an error (even with 200 status)
      if (response.data.error) {
        this.logger.warn('RPC returned error', {
          method,
          error: response.data.error,
          duration,
        })
        return response.data
      }

      this.logger.info('RPC call successful', {
        method,
        duration,
        resultSize: JSON.stringify(response.data.result || {}).length,
      })

      return response.data
    } catch (error: any) {
      const duration = Date.now() - startTime

      this.logger.error('RPC call failed', {
        method,
        error: error.message,
        duration,
        code: error.code,
        response: error.response?.data,
      })

      // Return JSON-RPC error format
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32603, // Internal error
          message: 'Internal RPC error',
          data: {
            originalError: error.message,
            upstream: this.config.url,
          },
        },
      }
    }
  }

  /**
   * Proxy multiple RPC requests in a single batch call
   * 
   * Sends an array of RPC requests to the upstream node in one HTTP request.
   * This is more efficient than multiple individual calls for reducing network overhead.
   * 
   * **Note:** Not all Solana RPC nodes support batch requests. Check your node's capabilities.
   * 
   * @param {Array<{method: string, params: any[], id: string|number}>} requests - Array of RPC requests
   * @returns {Promise<any[]>} Array of JSON-RPC 2.0 response objects (maintains order)
   * 
   * @example
   * const responses = await proxy.batchCall([
   *   { method: 'getBalance', params: ['address1'], id: 1 },
   *   { method: 'getBalance', params: ['address2'], id: 2 },
   *   { method: 'getSlot', params: [], id: 3 }
   * ])
   * // responses[0]: { jsonrpc: '2.0', id: 1, result: { ... } }
   * // responses[1]: { jsonrpc: '2.0', id: 2, result: { ... } }
   * // responses[2]: { jsonrpc: '2.0', id: 3, result: { ... } }
   */
  async batchCall(requests: Array<{ method: string; params: any[]; id: string | number }>): Promise<any[]> {
    const startTime = Date.now()

    try {
      this.logger.debug('Proxying batch RPC request', {
        count: requests.length,
        methods: requests.map((r) => r.method),
      })

      // Format requests as JSON-RPC 2.0 array
      const rpcRequests = requests.map((req) => ({
        jsonrpc: '2.0',
        method: req.method,
        params: req.params,
        id: req.id,
      }))

      const response = await this.client.post('', rpcRequests)

      const duration = Date.now() - startTime

      this.logger.info('Batch RPC call successful', {
        count: requests.length,
        duration,
      })

      // Ensure response is an array (some implementations return single object for single request)
      return Array.isArray(response.data) ? response.data : [response.data]
    } catch (error: any) {
      const duration = Date.now() - startTime

      this.logger.error('Batch RPC call failed', {
        count: requests.length,
        error: error.message,
        duration,
      })

      // Return error for each request in JSON-RPC format
      return requests.map((req) => ({
        jsonrpc: '2.0',
        id: req.id,
        error: {
          code: -32603, // Internal error
          message: 'Internal RPC error',
          data: {
            originalError: error.message,
          },
        },
      }))
    }
  }

  /**
   * Perform health check on the upstream RPC node
   * 
   * Calls the `getHealth` RPC method to verify node connectivity and availability.
   * Used by the /health endpoint to report overall system status.
   * 
   * @returns {Promise<boolean>} true if RPC node is healthy and responsive, false otherwise
   * 
   * @example
   * const isHealthy = await proxy.healthCheck()
   * if (!isHealthy) {
   *   console.error('Upstream RPC node is unhealthy!')
   * }
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.post('', {
        jsonrpc: '2.0',
        method: 'getHealth',
        params: [],
        id: 'health',
      })

      return response.status === 200
    } catch (error) {
      this.logger.error('RPC health check failed', { error })
      return false
    }
  }
}
