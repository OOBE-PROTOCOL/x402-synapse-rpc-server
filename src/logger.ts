/**
 * @fileoverview Winston Logger Configuration for x402 RPC Server
 * 
 * Provides structured logging with multiple transports (console + file) for
 * production-ready observability and debugging.
 * 
 * @author Oobe Protocol Team
 * @version 2.0.0
 * @license MIT
 * 
 * @description
 * Creates a Winston logger instance configured for x402 RPC server operations.
 * 
 * **Features:**
 * - **Multi-Transport Logging**: Console output for development + file logging for production
 * - **Structured JSON Logs**: Machine-readable JSON format for log aggregation tools
 * - **Colorized Console**: Human-friendly colorized output for development
 * - **Log Levels**: Configurable via LOG_LEVEL environment variable (debug/info/warn/error)
 * - **Error Stack Traces**: Automatic stack trace capture for error-level logs
 * - **Timestamp Formatting**: ISO timestamps for production, HH:mm:ss for console
 * 
 * **Log Transports:**
 * 1. **Console**: Colorized, human-readable output for development
 * 2. **error.log**: Error-level messages only (for alerting and debugging)
 * 3. **combined.log**: All log levels (for audit trail and analysis)
 * 
 * **Log Levels (from most to least verbose):**
 * - `error`: System errors, exceptions, failures (logged to error.log + combined.log + console)
 * - `warn`: Warnings, degraded functionality (logged to combined.log + console)
 * - `info`: General operational info (logged to combined.log + console)
 * - `http`: HTTP request/response logs (logged to combined.log + console)
 * - `debug`: Detailed diagnostic info (logged to combined.log + console, only if LOG_LEVEL=debug)
 * 
 * @see {@link https://github.com/winstonjs/winston} Winston Logging Library
 * 
 * @example
 * // Usage in application code:
 * import { createLogger } from './logger'
 * const logger = createLogger()
 * 
 * logger.info('Server started', { port: 3333, env: 'production' })
 * logger.error('Payment failed', { error: err.message, merchantId: '...' })
 * logger.debug('RPC call details', { method: 'getBalance', params: [...] })
 */

import winston from 'winston'

/**
 * Creates and configures a Winston logger instance
 * 
 * Initializes a logger with:
 * - JSON formatting for file transports (machine-readable)
 * - Colorized formatting for console transport (human-readable)
 * - Automatic timestamp injection
 * - Error stack trace capture
 * - Service metadata (`service: 'x402-rpc-server'`)
 * 
 * **Environment Variables:**
 * - `LOG_LEVEL`: Set log verbosity (debug | info | warn | error). Default: 'info'
 * 
 * **File Output:**
 * - `logs/error.log`: Error messages only
 * - `logs/combined.log`: All log levels
 * 
 * Note: The `logs/` directory must exist or will be created automatically by Winston.
 * 
 * @returns {winston.Logger} Configured Winston logger instance
 * 
 * @example
 * const logger = createLogger()
 * 
 * logger.info('Payment received', {
 *   amount: 0.001,
 *   currency: 'USDC',
 *   method: 'getBalance'
 * })
 * // Console: 12:34:56 [info]: Payment received {"amount":0.001,"currency":"USDC","method":"getBalance"}
 * // combined.log: {"level":"info","message":"Payment received","amount":0.001,"currency":"USDC","method":"getBalance","service":"x402-rpc-server","timestamp":"2026-01-05 12:34:56"}
 * 
 * @example
 * const logger = createLogger()
 * 
 * try {
 *   throw new Error('RPC timeout')
 * } catch (err) {
 *   logger.error('RPC call failed', { error: err.message, stack: err.stack })
 * }
 * // Logs to console + error.log + combined.log with full stack trace
 */
export function createLogger(): winston.Logger {
  /**
   * Base JSON format for file transports
   * - Includes timestamp in ISO format
   * - Captures error stack traces
   * - Supports string interpolation (splat)
   * - Outputs structured JSON
   */
  const format = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }), // Capture error stack traces
    winston.format.splat(), // Support for %s, %d string interpolation
    winston.format.json(), // Output as JSON
  )

  /**
   * Colorized format for console transport
   * - Human-readable output with colors
   * - Short timestamp (HH:mm:ss)
   * - Metadata displayed as inline JSON
   */
  const consoleFormat = winston.format.combine(
    winston.format.colorize(), // Colorize log levels (error=red, warn=yellow, info=green, etc.)
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...metadata }) => {
      let msg = `${timestamp} [${level}]: ${message}`

      // Append metadata as JSON if present (exclude timestamp to avoid duplication)
      if (Object.keys(metadata).length > 0) {
        const { timestamp: _, ...rest } = metadata
        msg += ` ${JSON.stringify(rest)}`
      }

      return msg
    }),
  )

  /**
   * Winston logger instance with configured transports
   */
  return winston.createLogger({
    /**
     * Global log level (can be overridden by LOG_LEVEL env var)
     * Options: 'error' | 'warn' | 'info' | 'http' | 'debug'
     */
    level: process.env.LOG_LEVEL || 'info',
    
    /**
     * Default format for file transports (JSON)
     */
    format,
    
    /**
     * Metadata automatically added to all log entries
     */
    defaultMeta: { service: 'x402-rpc-server' },
    
    /**
     * Transport configuration
     * - Console: Colorized output for development/monitoring
     * - error.log: Error-level messages for alerting
     * - combined.log: All messages for audit trail
     */
    transports: [
      /**
       * Console transport - outputs to stdout with colors
       * Used for: Development, Docker logs, systemd journal
       */
      new winston.transports.Console({
        format: consoleFormat,
      }),
      
      /**
       * File transport - error.log
       * Contains: Error-level messages only
       * Use case: Alerting, error monitoring, debugging failures
       */
      new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
      }),
      
      /**
       * File transport - combined.log
       * Contains: All log levels (debug, info, warn, error, http)
       * Use case: Audit trail, analytics, debugging, compliance
       */
      new winston.transports.File({
        filename: 'logs/combined.log',
      }),
    ],
  })
}
