# Synapse x402 RPC Server - API Documentation

## Server Information
- **Base URL**: https://x402.oobeprotocol.ai
- **Merchant Address**: BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR
- **Network**: solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp (Solana Mainnet)
- **Facilitator**: https://facilitator.payai.network

## Available Endpoints

### Health Check
```bash
curl https://x402.oobeprotocol.ai/health
```

### Discovery (List all RPC methods)
```bash
curl https://x402.oobeprotocol.ai/discovery | jq
```

## RPC Methods

All RPC methods are available at: `https://x402.oobeprotocol.ai/rpc/{methodName}`

### Method List (14 total):
1. **getAccountInfo** - $0.0005 USDC
2. **getBalance** - $0.0005 USDC
3. **getTransaction** - $0.00075 USDC
4. **getLatestBlockhash** - $0.0005 USDC
5. **getSlot** - $0.0005 USDC
6. **getBlockHeight** - $0.0005 USDC
7. **getBlockTime** - $0.0005 USDC
8. **getTokenAccountBalance** - $0.0005 USDC
9. **getTokenAccountsByOwner** - $0.001 USDC
10. **getRecentPerformanceSamples** - $0.0005 USDC
11. **simulateTransaction** - $0.00075 USDC
12. **sendTransaction** - $0.001 USDC
13. **getSignatureStatuses** - $0.00075 USDC
14. **getTokenSupply** - $0.0005 USDC

## Request Format

### JSON-RPC 2.0 Format (Required)
All requests must follow JSON-RPC 2.0 specification:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "<methodName>",
  "params": [...]
}
```

### Example Requests

#### 1. getAccountInfo
```bash
curl -X POST 'https://x402.oobeprotocol.ai/rpc/getAccountInfo' \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "getAccountInfo",
    "params": ["BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR"]
  }'
```

#### 2. getBalance
```bash
curl -X POST 'https://x402.oobeprotocol.ai/rpc/getBalance' \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "getBalance",
    "params": ["BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR"]
  }'
```

#### 3. getLatestBlockhash
```bash
curl -X POST 'https://x402.oobeprotocol.ai/rpc/getLatestBlockhash' \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "getLatestBlockhash",
    "params": []
  }'
```

#### 4. getTokenAccountsByOwner
```bash
curl -X POST 'https://x402.oobeprotocol.ai/rpc/getTokenAccountsByOwner' \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "getTokenAccountsByOwner",
    "params": [
      "BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR",
      {
        "mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
      },
      {
        "encoding": "jsonParsed"
      }
    ]
  }'
```

## Payment Protocol (x402 v2)

To access these endpoints with payment, you need:

1. **x402 client library** (e.g., @x402/client)
2. **Solana wallet** with USDC
3. **Facilitator integration** (PayAI)

### Payment Flow:
1. Client discovers resources via `/discovery`
2. Client requests payment proof from facilitator
3. Client includes `PAYMENT` header in request
4. Server verifies payment via facilitator
5. Server processes RPC call and returns result with `PAYMENT-RESPONSE` header

### Example with Payment Headers:
```bash
curl -X POST 'https://x402.oobeprotocol.ai/rpc/getAccountInfo' \
  -H 'Content-Type: application/json' \
  -H 'PAYMENT: <payment_proof_from_facilitator>' \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "getAccountInfo",
    "params": ["BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR"]
  }'
```

## Response Format

All successful responses follow JSON-RPC 2.0:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    // Method-specific result
  }
}
```

Errors follow JSON-RPC 2.0 error format:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32600,
    "message": "Invalid Request"
  }
}
```

## Integration Guide

### Using @x402/client (TypeScript/JavaScript)
```typescript
import { X402Client } from '@x402/client';

const client = new X402Client({
  facilitatorUrl: 'https://facilitator.payai.network',
  wallet: yourSolanaWallet,
});

const result = await client.call({
  resource: 'https://x402.oobeprotocol.ai/rpc/getAccountInfo',
  body: {
    jsonrpc: '2.0',
    id: 1,
    method: 'getAccountInfo',
    params: ['BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR']
  }
});
```

## Support

- **Explorer**: https://explorer.oobeprotocol.ai/merchants/BiHdXQqNXTgMrNikZxw4CMnD1z1t6K2tmtwyXgSWSKqR
- **GitHub**: https://github.com/oobeprotocol
- **Discord**: Join our community for support

## Notes

- ⚠️ **Important**: URL path is `/rpc/{methodName}` not `/{methodName}`
- ⚠️ **Format**: Always use JSON-RPC 2.0 format with `jsonrpc`, `id`, `method`, `params`
- ⚠️ **Payment**: Free tier available for testing (no PAYMENT header = 402 error)
- ⚠️ **Timeout**: Standard operations: 30s, Heavy operations: 60s
- ⚠️ **Rate Limiting**: Apply fair usage policies to avoid throttling

## Pricing Summary

| Method | Price (USDC) | Timeout |
|--------|-------------|---------|
| getAccountInfo | $0.0005 | 30s |
| getBalance | $0.0005 | 30s |
| getTransaction | $0.00075 | 30s |
| getLatestBlockhash | $0.0005 | 30s |
| getSlot | $0.0005 | 30s |
| getBlockHeight | $0.0005 | 30s |
| getBlockTime | $0.0005 | 30s |
| getTokenAccountBalance | $0.0005 | 30s |
| getTokenAccountsByOwner | $0.001 | 30s |
| getRecentPerformanceSamples | $0.0005 | 30s |
| simulateTransaction | $0.00075 | 30s |
| sendTransaction | $0.001 | 30s |
| getSignatureStatuses | $0.00075 | 30s |
| getTokenSupply | $0.0005 | 30s |

**Total**: 14 RPC methods covering all essential Solana operations
