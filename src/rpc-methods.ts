/**
 * @fileoverview Solana RPC Method Configuration and Validation Schemas
 * 
 * Defines all 14 supported Solana RPC methods with:
 * - USDC pricing per request
 * - Zod validation schemas for type-safe request validation
 * - Timeout configurations for different complexity levels
 * - Human-readable descriptions for API documentation
 * 
 * @author Oobe Protocol Team
 * @version 2.0.0
 * @license MIT
 * 
 * @description
 * This module provides comprehensive RPC method configuration for the x402 payment-protected
 * Solana RPC server. Each method includes:
 * 
 * **Pricing Strategy:**
 * - Read operations (getBalance, getSlot): $0.0015 USDC
 * - Standard queries (getAccountInfo, getTransaction): $0.003-$0.006 USDC
 * - Complex queries (getTokenAccountsByOwner): $0.01 USDC
 * - Heavy operations (getBlock, getProgramAccounts): $0.015-$0.04 USDC
 * - Write operations (sendTransaction): $0.05 USDC (highest cost)
 * 
 * **Validation:**
 * All request schemas follow JSON-RPC 2.0 specification with Solana-specific parameters.
 * Uses Zod for runtime type checking and automatic TypeScript type inference.
 * 
 * **Timeout Configuration:**
 * - Fast operations: 30 seconds (getBalance, getSlot, etc.)
 * - Heavy operations: 60 seconds (getBlock, getProgramAccounts, sendTransaction)
 * 
 * @see {@link https://solana.com/docs/rpc} Solana RPC API Documentation
 * @see {@link https://www.jsonrpc.org/specification} JSON-RPC 2.0 Specification
 * @see {@link https://zod.dev} Zod Schema Validation
 */

import { z } from 'zod'

/**
 * RPC Method Configuration Interface
 * 
 * Defines the structure for configuring a single Solana RPC method
 * with payment pricing, timeout, description, and request validation.
 * 
 * @interface RPCMethodConfig
 * @property {string} method - The Solana RPC method name (e.g., 'getAccountInfo')
 * @property {number} priceUSDC - Price in USDC for calling this method (e.g., 0.001 = $0.001 USDC)
 * @property {string} description - Human-readable description for API documentation
 * @property {number} timeout - Request timeout in seconds (30 for fast, 60 for heavy operations)
 * @property {z.ZodObject<any>} schema - Zod schema for validating JSON-RPC request body
 * 
 * @example
 * {
 *   method: 'getBalance',
 *   priceUSDC: 0.0015,
 *   description: 'Get lamport balance of a given public key',
 *   timeout: 30,
 *   schema: GetBalanceRequestSchema
 * }
 */
export interface RPCMethodConfig {
  method: string
  priceUSDC: number
  description: string
  timeout: number
  schema: z.ZodObject<any>
}

// ============================================================================
// Zod Validation Schemas for Solana RPC Methods
// ============================================================================

/**
 * Schema for getAccountInfo RPC method
 * 
 * Returns all information associated with the account of provided Pubkey.
 * 
 * @param {string} params[0] - Pubkey of account to query (base58 encoded string)
 * @param {Object} [params[1]] - Configuration object
 * @param {string} [params[1].encoding] - Encoding for account data: base58, base64, base64+zstd, or jsonParsed
 * @param {string} [params[1].commitment] - Commitment level: processed, confirmed, or finalized
 * @param {Object} [params[1].dataSlice] - Request a slice of the account's data
 * @param {number} params[1].dataSlice.offset - Byte offset from which to start reading
 * @param {number} params[1].dataSlice.length - Number of bytes to read
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getAccountInfo",
 *   "params": [
 *     "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
 *     { "encoding": "jsonParsed", "commitment": "finalized" }
 *   ]
 * }
 */
const GetAccountInfoRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getAccountInfo'),
  params: z.tuple([
    z.string(), // pubkey
    z
      .object({
        encoding: z.enum(['base58', 'base64', 'base64+zstd', 'jsonParsed']).optional(),
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
        dataSlice: z
          .object({
            offset: z.number(),
            length: z.number(),
          })
          .optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getBalance RPC method
 * 
 * Returns the lamport balance of the account of provided Pubkey.
 * 
 * @param {string} params[0] - Pubkey of account to query (base58 encoded string)
 * @param {Object} [params[1]] - Configuration object
 * @param {string} [params[1].commitment] - Commitment level: processed, confirmed, or finalized
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getBalance",
 *   "params": ["83astBRguLMdt2h5U1Tpdq5tjFoJ6noeGwaY3mDLVcri"]
 * }
 */
const GetBalanceRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getBalance'),
  params: z.tuple([
    z.string(), // pubkey
    z
      .object({
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getBlock RPC method
 * 
 * Returns identity and transaction information about a confirmed block in the ledger.
 * 
 * @param {number} params[0] - Slot number
 * @param {Object} [params[1]] - Configuration object
 * @param {string} [params[1].encoding] - Encoding for transaction data: json, jsonParsed, base58, or base64
 * @param {string} [params[1].transactionDetails] - Level of detail: full, signatures, or none
 * @param {boolean} [params[1].rewards] - Whether to populate rewards array (default: true)
 * @param {string} [params[1].commitment] - Commitment level: confirmed or finalized
 * @param {number} [params[1].maxSupportedTransactionVersion] - Maximum transaction version to return
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getBlock",
 *   "params": [430, { "encoding": "json", "maxSupportedTransactionVersion": 0 }]
 * }
 */
const GetBlockRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getBlock'),
  params: z.tuple([
    z.number(), // slot
    z
      .object({
        encoding: z.enum(['json', 'jsonParsed', 'base58', 'base64']).optional(),
        transactionDetails: z.enum(['full', 'signatures', 'none']).optional(),
        rewards: z.boolean().optional(),
        commitment: z.enum(['confirmed', 'finalized']).optional(),
        maxSupportedTransactionVersion: z.number().optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getTransaction RPC method
 * 
 * Returns transaction details for a confirmed transaction.
 * 
 * @param {string} params[0] - Transaction signature (base58 encoded string)
 * @param {Object} [params[1]] - Configuration object
 * @param {string} [params[1].encoding] - Encoding for transaction data: json, jsonParsed, base58, or base64
 * @param {string} [params[1].commitment] - Commitment level: confirmed or finalized
 * @param {number} [params[1].maxSupportedTransactionVersion] - Maximum transaction version to return
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getTransaction",
 *   "params": [
 *     "2nBhEBYYvfaAe16UMNqRHre4YNSskvuYgx3M6E4JP1oDYvZEJHvoPzyUidNgNX5r9sTyN1J9UxtbCXy2rqYcuyuv",
 *     { "encoding": "json", "maxSupportedTransactionVersion": 0 }
 *   ]
 * }
 */
const GetTransactionRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getTransaction'),
  params: z.tuple([
    z.string(), // signature
    z
      .object({
        encoding: z.enum(['json', 'jsonParsed', 'base58', 'base64']).optional(),
        commitment: z.enum(['confirmed', 'finalized']).optional(),
        maxSupportedTransactionVersion: z.number().optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for sendTransaction RPC method
 * 
 * Submits a signed transaction to the cluster for processing.
 * Most expensive operation due to network propagation and state modification.
 * 
 * @param {string} params[0] - Fully signed transaction as base64 encoded string
 * @param {Object} [params[1]] - Configuration object
 * @param {boolean} [params[1].skipPreflight] - Skip preflight transaction checks (default: false)
 * @param {string} [params[1].preflightCommitment] - Commitment level for preflight: processed, confirmed, or finalized
 * @param {string} [params[1].encoding] - Encoding for transaction: base58 or base64
 * @param {number} [params[1].maxRetries] - Maximum times for RPC node to retry sending transaction to leader
 * @param {number} [params[1].minContextSlot] - Minimum slot that request can be evaluated at
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "sendTransaction",
 *   "params": [
 *     "4hXTCkRzt9WyecNzV1XPgCDfGAZzQKNxLXgynz5QDuWWPSAZBZSHptvWRL3BjCvzUXRdKvHL2b7yGrRQcWyaqsaBCncVG7BFggS8w9snUts67BSh3EqKpXLUm5UMHfD7ZBe9GhARjbNQMLJ1QD3Spr6oMTBU6EhdB4RD8CP2xUxr2u3d6fos36PD98XS6oX8TQjLpsMwncs5DAMiD4nNnR8NBfyghGCWvCVifVwvA8B8TJxE1aiyiv2L429BCWfyzAme5sZW8rDb14NeCQHhZbtNqfXhcp2tAnaAT",
 *     { "encoding": "base64" }
 *   ]
 * }
 */
const SendTransactionRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('sendTransaction'),
  params: z.tuple([
    z.string(), // signed transaction (base64)
    z
      .object({
        skipPreflight: z.boolean().optional(),
        preflightCommitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
        encoding: z.enum(['base58', 'base64']).optional(),
        maxRetries: z.number().optional(),
        minContextSlot: z.number().optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getLatestBlockhash RPC method
 * 
 * Returns the latest blockhash. Critical for transaction construction.
 * 
 * @param {Object} [params[0]] - Configuration object
 * @param {string} [params[0].commitment] - Commitment level: processed, confirmed, or finalized
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getLatestBlockhash",
 *   "params": [{ "commitment": "finalized" }]
 * }
 */
const GetLatestBlockhashRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getLatestBlockhash'),
  params: z.tuple([
    z
      .object({
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getSlot RPC method
 * 
 * Returns the current slot the node is processing.
 * Fast, lightweight operation for blockchain height monitoring.
 * 
 * @param {Object} [params[0]] - Configuration object
 * @param {string} [params[0].commitment] - Commitment level: processed, confirmed, or finalized
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getSlot",
 *   "params": [{ "commitment": "finalized" }]
 * }
 */
const GetSlotRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getSlot'),
  params: z.tuple([
    z
      .object({
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getSignatureStatuses RPC method
 * 
 * Returns the statuses of a list of signatures.
 * Useful for monitoring transaction confirmation status.
 * 
 * @param {string[]} params[0] - Array of transaction signatures (base58 encoded strings)
 * @param {Object} [params[1]] - Configuration object
 * @param {boolean} [params[1].searchTransactionHistory] - Search ledger history (default: false)
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getSignatureStatuses",
 *   "params": [
 *     ["5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW"],
 *     { "searchTransactionHistory": true }
 *   ]
 * }
 */
const GetSignatureStatusesRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getSignatureStatuses'),
  params: z.tuple([
    z.array(z.string()), // signatures array
    z
      .object({
        searchTransactionHistory: z.boolean().optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getTokenAccountsByOwner RPC method
 * 
 * Returns all SPL Token accounts by token owner.
 * More expensive operation due to index scan and filtering.
 * 
 * @param {string} params[0] - Owner's Pubkey (base58 encoded string)
 * @param {Object} params[1] - Filter object (must provide either mint or programId)
 * @param {string} [params[1].mint] - Mint address to filter by
 * @param {string} [params[1].programId] - Token program ID to filter by
 * @param {Object} [params[2]] - Configuration object
 * @param {string} [params[2].encoding] - Encoding for account data
 * @param {string} [params[2].commitment] - Commitment level
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getTokenAccountsByOwner",
 *   "params": [
 *     "4Qkev8aNZcqFNSRhQzwyLMFSsi94jHqE8WNVTJzTP99F",
 *     { "mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
 *     { "encoding": "jsonParsed" }
 *   ]
 * }
 */
const GetTokenAccountsByOwnerRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getTokenAccountsByOwner'),
  params: z.tuple([
    z.string(), // owner pubkey
    z.object({
      mint: z.string().optional(),
      programId: z.string().optional(),
    }),
    z
      .object({
        encoding: z.enum(['base58', 'base64', 'base64+zstd', 'jsonParsed']).optional(),
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getProgramAccounts RPC method
 * 
 * Returns all accounts owned by a program.
 * Highest cost operation due to full index scan with optional filtering.
 * Can return large result sets. Consider using filters to reduce data.
 * 
 * @param {string} params[0] - Program ID (base58 encoded Pubkey string)
 * @param {Object} [params[1]] - Configuration object
 * @param {string} [params[1].commitment] - Commitment level
 * @param {string} [params[1].encoding] - Encoding for account data
 * @param {Array} [params[1].filters] - Filter results using memcmp and dataSize filters
 * @param {boolean} [params[1].withContext] - Wrap result in RpcResponse JSON object
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getProgramAccounts",
 *   "params": [
 *     "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
 *     {
 *       "encoding": "jsonParsed",
 *       "filters": [{ "dataSize": 165 }]
 *     }
 *   ]
 * }
 */
const GetProgramAccountsRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getProgramAccounts'),
  params: z.tuple([
    z.string(), // program id
    z
      .object({
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
        encoding: z.enum(['base58', 'base64', 'base64+zstd', 'jsonParsed']).optional(),
        filters: z.array(z.any()).optional(),
        withContext: z.boolean().optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for simulateTransaction RPC method
 * 
 * Simulates sending a transaction without actually executing it.
 * Useful for preflight checks, gas estimation, and error detection.
 * 
 * @param {string} params[0] - Signed transaction as base64 encoded string
 * @param {Object} [params[1]] - Configuration object
 * @param {string} [params[1].commitment] - Commitment level
 * @param {string} [params[1].encoding] - Encoding for transaction
 * @param {boolean} [params[1].replaceRecentBlockhash] - Replace recent blockhash with latest
 * @param {Object} [params[1].accounts] - Accounts configuration for simulation
 * @param {string} [params[1].accounts.encoding] - Encoding for returned account data
 * @param {string[]} [params[1].accounts.addresses] - Array of accounts to return
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "simulateTransaction",
 *   "params": [
 *     "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEDArczbMia1tLmq7zz4DinMNN0pJ1JtLdqIJPUw3YrGCzYAMHBsgN27lcgB6H2WQvFgyZuJYHa46puOQo9yQ8CVQbd9uHXZaGT2cvhRs7reawctIXtX1s3kTqM9YV+/wCp20C7Wj2aiuk5TReAXo+VTVg8QTHjs0UjNMMKCvpzZ+ABAgEBARU=",
 *     { "encoding": "base64" }
 *   ]
 * }
 */
const SimulateTransactionRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('simulateTransaction'),
  params: z.tuple([
    z.string(), // transaction (base64)
    z
      .object({
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
        encoding: z.enum(['base58', 'base64']).optional(),
        replaceRecentBlockhash: z.boolean().optional(),
        accounts: z
          .object({
            encoding: z.enum(['base58', 'base64', 'base64+zstd', 'jsonParsed']).optional(),
            addresses: z.array(z.string()).optional(),
          })
          .optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getRecentPerformanceSamples RPC method
 * 
 * Returns a list of recent performance samples.
 * Useful for network performance monitoring and analytics.
 * 
 * @param {number} [params[0]] - Number of samples to return (max 720)
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getRecentPerformanceSamples",
 *   "params": [4]
 * }
 */
const GetRecentPerformanceSamplesRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getRecentPerformanceSamples'),
  params: z.tuple([z.number().optional()]), // limit
})

/**
 * Schema for getBlockHeight RPC method
 * 
 * Returns the current block height of the node.
 * Fast operation for monitoring blockchain progress.
 * 
 * @param {Object} [params[0]] - Configuration object
 * @param {string} [params[0].commitment] - Commitment level
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getBlockHeight"
 * }
 */
const GetBlockHeightRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getBlockHeight'),
  params: z.tuple([
    z
      .object({
        commitment: z.enum(['processed', 'confirmed', 'finalized']).optional(),
      })
      .optional(),
  ]),
})

/**
 * Schema for getBlockTime RPC method
 * 
 * Returns the estimated production time of a block as Unix timestamp.
 * Useful for time-based analysis and historical data queries.
 * 
 * @param {number} params[0] - Block slot number
 * 
 * @example
 * {
 *   "jsonrpc": "2.0",
 *   "id": 1,
 *   "method": "getBlockTime",
 *   "params": [5]
 * }
 */
const GetBlockTimeRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('getBlockTime'),
  params: z.tuple([z.number()]), // slot
})

// ============================================================================
// RPC Methods Configuration Export
// ============================================================================

/**
 * Complete configuration map of all supported Solana RPC methods
 * 
 * Each method is configured with:
 * - **method**: Solana RPC method name matching JSON-RPC spec
 * - **priceUSDC**: Cost per request in USDC (ranges from $0.0005 to $0.01)
 * - **description**: Human-readable description for API docs and discovery
 * - **timeout**: Request timeout in seconds (30s for fast, 60s for heavy operations)
 * - **schema**: Zod validation schema for request body type checking
 * 
 * **Pricing Tiers:**
 * - Tier 1 ($0.0005): getBalance, getLatestBlockhash, getSlot, getBlockHeight
 * - Tier 2 ($0.001): getAccountInfo, getSignatureStatuses, getRecentPerformanceSamples, getBlockTime
 * - Tier 3 ($0.002): getTransaction, simulateTransaction
 * - Tier 4 ($0.003): getTokenAccountsByOwner
 * - Tier 5 ($0.005): getBlock
 * - Tier 6 ($0.01): sendTransaction, getProgramAccounts
 * 
 * @constant
 * @type {Record<string, RPCMethodConfig>}
 * 
 * @example
 * // Access method configuration:
 * const getBalanceConfig = RPC_METHODS['getBalance']
 * console.log(getBalanceConfig.priceUSDC) // 0.0005
 * 
 * // Validate request:
 * const request = { jsonrpc: '2.0', id: 1, method: 'getBalance', params: ['...'] }
 * getBalanceConfig.schema.parse(request) // Throws if invalid
 */
export const RPC_METHODS: Record<string, RPCMethodConfig> = {
  getAccountInfo: {
    method: 'getAccountInfo',
    priceUSDC: 0.01,
    description: 'Get account information for a given public key',
    timeout: 30,
    schema: GetAccountInfoRequestSchema,
  },
  getBalance: {
    method: 'getBalance',
    priceUSDC: 0.01,
    description: 'Get lamport balance of a given public key',
    timeout: 30,
    schema: GetBalanceRequestSchema,
  },
  getBlock: {
    method: 'getBlock',
    priceUSDC: 0.03,
    description: 'Get confirmed block with transaction details',
    timeout: 60,
    schema: GetBlockRequestSchema,
  },
  getTransaction: {
    method: 'getTransaction',
    priceUSDC: 0.012,
    description: 'Get confirmed transaction details',
    timeout: 30,
    schema: GetTransactionRequestSchema,
  },
  sendTransaction: {
    method: 'sendTransaction',
    priceUSDC: 0.20,
    description: 'Submit a signed transaction to the cluster for processing',
    timeout: 60,
    schema: SendTransactionRequestSchema,
  },
  getLatestBlockhash: {
    method: 'getLatestBlockhash',
    priceUSDC: 0.01,
    description: 'Get the latest blockhash',
    timeout: 30,
    schema: GetLatestBlockhashRequestSchema,
  },
  getSlot: {
    method: 'getSlot',
    priceUSDC: 0.01,
    description: 'Get the current slot the node is processing',
    timeout: 30,
    schema: GetSlotRequestSchema,
  },
  getSignatureStatuses: {
    method: 'getSignatureStatuses',
    priceUSDC: 0.01,
    description: 'Get statuses for a batch of transaction signatures',
    timeout: 30,
    schema: GetSignatureStatusesRequestSchema,
  },
  getTokenAccountsByOwner: {
    method: 'getTokenAccountsByOwner',
    priceUSDC: 0.02,
    description: 'Get all SPL token accounts by owner',
    timeout: 60,
    schema: GetTokenAccountsByOwnerRequestSchema,
  },
  getProgramAccounts: {
    method: 'getProgramAccounts',
    priceUSDC: 0.08,
    description: 'Get accounts owned by a specified program',
    timeout: 60,
    schema: GetProgramAccountsRequestSchema,
  },
  simulateTransaction: {
    method: 'simulateTransaction',
    priceUSDC: 0.012,
    description: 'Simulate sending a transaction',
    timeout: 60,
    schema: SimulateTransactionRequestSchema,
  },
  getRecentPerformanceSamples: {
    method: 'getRecentPerformanceSamples',
    priceUSDC: 0.01,
    description: 'Get recent performance samples',
    timeout: 30,
    schema: GetRecentPerformanceSamplesRequestSchema,
  },
  getBlockHeight: {
    method: 'getBlockHeight',
    priceUSDC: 0.01,
    description: 'Get the current block height',
    timeout: 30,
    schema: GetBlockHeightRequestSchema,
  },
  getBlockTime: {
    method: 'getBlockTime',
    priceUSDC: 0.01,
    description: 'Get the estimated production time of a block',
    timeout: 30,
    schema: GetBlockTimeRequestSchema,
  },
}
