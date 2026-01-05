/**
 * @fileoverview x402 v1 OutputSchema Definitions for Solana RPC Methods
 * 
 * Defines outputSchema for all 14 RPC methods following x402 v1 specification:
 * - input: How to call the API (method, bodyType, bodyFields with JSON-RPC params)
 * - output: What the API returns (Solana response structure)
 * 
 * @author Oobe Protocol Team
 * @version 1.0.0
 * @see {@link https://github.com/coinbase/x402/blob/main/specs/x402-specification-v1.md}
 */

/**
 * OutputSchema structure for x402 v1
 * @interface OutputSchema
 * @property {object} input - How to call the endpoint
 * @property {string} input.type - Always 'http'
 * @property {string} input.method - HTTP method (POST for RPC)
 * @property {string} input.bodyType - Content type ('json')
 * @property {object} input.bodyFields - JSON-RPC 2.0 request fields
 * @property {object} output - What the endpoint returns
 */

export const OUTPUT_SCHEMAS = {
  getAccountInfo: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: {
          type: 'string',
          const: '2.0',
          description: 'JSON-RPC version',
        },
        id: {
          type: ['string', 'number'],
          description: 'Request identifier',
        },
        method: {
          type: 'string',
          const: 'getAccountInfo',
          description: 'RPC method name',
        },
        params: {
          type: 'array',
          description: 'Method parameters: [publicKey, config]',
          items: [
            {
              type: 'string',
              description: 'Account public key (base58 encoded)',
            },
            {
              type: 'object',
              description: 'Optional configuration',
              properties: {
                encoding: {
                  type: 'string',
                  enum: ['base58', 'base64', 'base64+zstd', 'jsonParsed'],
                },
                commitment: {
                  type: 'string',
                  enum: ['finalized', 'confirmed', 'processed'],
                },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'object',
          properties: {
            context: {
              type: 'object',
              properties: {
                slot: { type: 'number' },
              },
            },
            value: {
              type: ['object', 'null'],
              properties: {
                lamports: { type: 'number', description: 'Account balance in lamports' },
                owner: { type: 'string', description: 'Owner program public key' },
                executable: { type: 'boolean', description: 'Whether account is executable' },
                rentEpoch: { type: 'number', description: 'Rent epoch' },
                data: {
                  description: 'Account data (encoding depends on request)',
                },
              },
            },
          },
        },
      },
    },
  },

  getBalance: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getBalance' },
        params: {
          type: 'array',
          description: '[publicKey, config]',
          items: [
            { type: 'string', description: 'Public key (base58)' },
            {
              type: 'object',
              properties: {
                commitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'object',
          properties: {
            context: { type: 'object', properties: { slot: { type: 'number' } } },
            value: { type: 'number', description: 'Lamports balance' },
          },
        },
      },
    },
  },

  getBlock: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getBlock' },
        params: {
          type: 'array',
          description: '[slot, config]',
          items: [
            { type: 'number', description: 'Slot number' },
            {
              type: 'object',
              properties: {
                encoding: { type: 'string', enum: ['json', 'jsonParsed', 'base58', 'base64'] },
                transactionDetails: { type: 'string', enum: ['full', 'accounts', 'signatures', 'none'] },
                rewards: { type: 'boolean' },
                commitment: { type: 'string', enum: ['finalized', 'confirmed'] },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: ['object', 'null'],
          properties: {
            blockhash: { type: 'string' },
            previousBlockhash: { type: 'string' },
            parentSlot: { type: 'number' },
            transactions: { type: 'array' },
            rewards: { type: 'array' },
            blockTime: { type: ['number', 'null'] },
            blockHeight: { type: ['number', 'null'] },
          },
        },
      },
    },
  },

  getTransaction: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getTransaction' },
        params: {
          type: 'array',
          description: '[signature, config]',
          items: [
            { type: 'string', description: 'Transaction signature (base58)' },
            {
              type: 'object',
              properties: {
                encoding: { type: 'string', enum: ['json', 'jsonParsed', 'base58', 'base64'] },
                commitment: { type: 'string', enum: ['finalized', 'confirmed'] },
                maxSupportedTransactionVersion: { type: 'number' },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: ['object', 'null'],
          properties: {
            slot: { type: 'number' },
            transaction: { type: 'object' },
            blockTime: { type: ['number', 'null'] },
            meta: { type: ['object', 'null'] },
          },
        },
      },
    },
  },

  sendTransaction: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'sendTransaction' },
        params: {
          type: 'array',
          description: '[transaction, config]',
          items: [
            { type: 'string', description: 'Signed transaction (base58 or base64)' },
            {
              type: 'object',
              properties: {
                encoding: { type: 'string', enum: ['base58', 'base64'] },
                skipPreflight: { type: 'boolean' },
                preflightCommitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
                maxRetries: { type: 'number' },
                minContextSlot: { type: 'number' },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'string',
          description: 'Transaction signature',
        },
      },
    },
  },

  getLatestBlockhash: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getLatestBlockhash' },
        params: {
          type: 'array',
          items: [
            {
              type: 'object',
              properties: {
                commitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'object',
          properties: {
            context: { type: 'object', properties: { slot: { type: 'number' } } },
            value: {
              type: 'object',
              properties: {
                blockhash: { type: 'string' },
                lastValidBlockHeight: { type: 'number' },
              },
            },
          },
        },
      },
    },
  },

  getSlot: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getSlot' },
        params: {
          type: 'array',
          items: [
            {
              type: 'object',
              properties: {
                commitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: { type: 'number', description: 'Current slot' },
      },
    },
  },

  getSignatureStatuses: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getSignatureStatuses' },
        params: {
          type: 'array',
          description: '[signatures, config]',
          items: [
            {
              type: 'array',
              description: 'Array of transaction signatures',
              items: { type: 'string' },
            },
            {
              type: 'object',
              properties: {
                searchTransactionHistory: { type: 'boolean' },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'object',
          properties: {
            context: { type: 'object', properties: { slot: { type: 'number' } } },
            value: {
              type: 'array',
              items: {
                type: ['object', 'null'],
                properties: {
                  slot: { type: 'number' },
                  confirmations: { type: ['number', 'null'] },
                  err: { description: 'Error if failed' },
                  confirmationStatus: { type: 'string', enum: ['processed', 'confirmed', 'finalized'] },
                },
              },
            },
          },
        },
      },
    },
  },

  getTokenAccountsByOwner: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getTokenAccountsByOwner' },
        params: {
          type: 'array',
          description: '[ownerPubkey, filter, config]',
          items: [
            { type: 'string', description: 'Owner public key' },
            {
              type: 'object',
              description: 'Filter by mint or programId',
              properties: {
                mint: { type: 'string' },
                programId: { type: 'string' },
              },
            },
            {
              type: 'object',
              properties: {
                encoding: { type: 'string', enum: ['base58', 'base64', 'base64+zstd', 'jsonParsed'] },
                commitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'object',
          properties: {
            context: { type: 'object', properties: { slot: { type: 'number' } } },
            value: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  pubkey: { type: 'string' },
                  account: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  getProgramAccounts: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getProgramAccounts' },
        params: {
          type: 'array',
          description: '[programId, config]',
          items: [
            { type: 'string', description: 'Program public key' },
            {
              type: 'object',
              properties: {
                encoding: { type: 'string', enum: ['base58', 'base64', 'base64+zstd', 'jsonParsed'] },
                commitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
                filters: { type: 'array' },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pubkey: { type: 'string' },
              account: { type: 'object' },
            },
          },
        },
      },
    },
  },

  simulateTransaction: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'simulateTransaction' },
        params: {
          type: 'array',
          description: '[transaction, config]',
          items: [
            { type: 'string', description: 'Transaction (base58 or base64)' },
            {
              type: 'object',
              properties: {
                encoding: { type: 'string', enum: ['base58', 'base64'] },
                commitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
                sigVerify: { type: 'boolean' },
                replaceRecentBlockhash: { type: 'boolean' },
                accounts: {
                  type: 'object',
                  properties: {
                    encoding: { type: 'string' },
                    addresses: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'object',
          properties: {
            context: { type: 'object', properties: { slot: { type: 'number' } } },
            value: {
              type: 'object',
              properties: {
                err: { description: 'Error if failed' },
                logs: { type: 'array', items: { type: 'string' } },
                accounts: { type: ['array', 'null'] },
                unitsConsumed: { type: 'number' },
                returnData: { type: ['object', 'null'] },
              },
            },
          },
        },
      },
    },
  },

  getRecentPerformanceSamples: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getRecentPerformanceSamples' },
        params: {
          type: 'array',
          items: [{ type: 'number', description: 'Number of samples (max 720)' }],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              slot: { type: 'number' },
              numTransactions: { type: 'number' },
              numSlots: { type: 'number' },
              samplePeriodSecs: { type: 'number' },
            },
          },
        },
      },
    },
  },

  getBlockHeight: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getBlockHeight' },
        params: {
          type: 'array',
          items: [
            {
              type: 'object',
              properties: {
                commitment: { type: 'string', enum: ['finalized', 'confirmed', 'processed'] },
              },
            },
          ],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: { type: 'number', description: 'Current block height' },
      },
    },
  },

  getBlockTime: {
    input: {
      type: 'http',
      method: 'POST',
      bodyType: 'json',
      bodyFields: {
        jsonrpc: { type: 'string', const: '2.0' },
        id: { type: ['string', 'number'] },
        method: { type: 'string', const: 'getBlockTime' },
        params: {
          type: 'array',
          items: [{ type: 'number', description: 'Slot number' }],
        },
      },
    },
    output: {
      type: 'object',
      properties: {
        jsonrpc: { type: 'string' },
        id: { type: ['string', 'number'] },
        result: {
          type: ['number', 'null'],
          description: 'Estimated production time as Unix timestamp',
        },
      },
    },
  },
}
