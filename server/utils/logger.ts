import { createConsola } from 'consola';
import type { LogObject } from 'consola';

const SENSITIVE_KEYS = [
  /password/i,
  /token/i,
  /secret/i,
  /authorization/i,
  /cookie/i,
  /api[_-]?key/i,
  /otp/i
];

function isSensitiveKey(key: string) {
  return SENSITIVE_KEYS.some((pattern) => pattern.test(key));
}

function sanitize(value: any, seen = new WeakSet()): any {
  if (!value || typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return '[Circular]';
  }

  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item, seen));
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, val]) => [
      key,
      isSensitiveKey(key) ? '[REDACTED]' : sanitize(val, seen)
    ])
  );
}

function normalizeArgs(args: unknown[]) {
  if (args.every((value) => typeof value === 'string')) {
    return {
      message: args.join(' ')
    };
  }

  return {
    args: sanitize(args)
  };
}

function log(data: LogObject) {
  const output = JSON.stringify({
    level: data.type,
    timestamp: new Date().toISOString(),
    ...normalizeArgs(data.args),
    ...sanitize(omit(data, ['type', 'level', 'tag', 'date', 'args']))
  });

  const stream = data.type === 'error' || data.type === 'warn' ? process.stderr : process.stdout;
  stream.write(`${output}\n`);
}

export const logger = createConsola({
  level: 5,
  reporters: [{ log }]
});
