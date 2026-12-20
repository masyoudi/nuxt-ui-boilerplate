/**
 * Omit object by key
 * @param source - Source object
 * @param keys - Object keys to remove
 * @returns object
 */
export function omit<T extends object, Keys extends keyof T>(source: T, keys: Keys | Keys[] | readonly Keys[]) {
  const filteredKeys = Object.keys(source).filter((key) => !toArray(keys as string[], true).includes(key));
  const result = filteredKeys.reduce((prev: Record<string, any>, key) => {
    prev[key] = (source as any)[key];

    return prev;
  }, {});

  return result as Omit<T, Keys>;
}

/**
 * Pick object by key
 * @param source - Source object
 * @param keys - Object keys to pick
 * @returns object
 */
export function pick<T extends object, Keys extends keyof T>(source: T, keys: Keys | Keys[] | readonly Keys[]) {
  const filteredKeys = Object.keys(source).filter((key) => toArray(keys as string[], true).includes(key));
  const result = filteredKeys.reduce((prev: Record<string, any>, key) => {
    prev[key] = (source as any)[key];

    return prev;
  }, {});

  return result as Pick<T, Keys>;
}

/**
 * Set data as array
 * @param value - Value to check
 * @param assign - Force assign to array
 * @returns array
 */
export function toArray<T>(value: T | T[], assign: boolean = false): NonNullable<T>[] {
  return Array.isArray(value) ? [...(value as any)] : assign ? value ? [value] : [] : [];
}

/**
 * Check `value` is an empty string
 * @param value - Value to check
 * @param defaultIfNotString - Default checking if value not a string
 * @returns boolean
 */
export function isEmptyString(value: any, defaultIfNotString: boolean = true): boolean {
  return typeof value === 'string' ? String(value).trim() === '' : defaultIfNotString;
};

/**
 * Uppercase the first char in every word
 * @param value - Value to convert
 * @returns String
 */
export function ucFirst(value: string) {
  return String(value).split(' ').map((v) => v.charAt(0).toUpperCase() + v.substring(1).toLowerCase()).join(' ');
}

/**
 * Get object constructor type
 * @param value - Value to check
 * @returns string
 */
export function getObjectType(value: any) {
  return Object.prototype.toString.call(value).replace(/^\[object (\S+)\]$/, '$1').toLowerCase();
}

/**
 * Check if value match with provided type
 * @param value - Value to check
 * @param type - Type to check
 * @returns boolean
 */
export function isObjectType(
  value: any,
  type: string | 'string' | 'number' | 'boolean' | 'function' | 'object' | 'date' | 'regex' | 'map' | 'set'
) {
  return getObjectType(value) === type;
}

/**
 * Flatten nested object
 * @param target - Object to parse
 * @returns object
 */
export function flatObject(target: Record<string, any>, delimiter: string = '.') {
  const output: Record<string, any> = {};

  const iterator = (result: Record<string, any>, separator: string, value: any, key: string) => {
    let k: number | string;

    if (typeof value !== 'object') {
      result[key] = value;
    }

    if (Array.isArray(value)) {
      for (k = 0; k < value.length; k++) {
        iterator(result, separator, value[k], key.concat('[', k.toString(), ']'));
      }
    }

    if (typeof value === 'object' && !Array.isArray(value)) {
      for (k in value) {
        iterator(result, separator, value[k], (key ? key + separator : key).concat(k));
      }
    }
  };

  if (typeof target == 'object') {
    iterator(output, delimiter, target, '');
  }

  return output;
}

/**
 * Get object value by key even nested object
 * @param object - Source data
 * @param path - Key of object
 * @param defaultValue - Default value if result is undefined
 */
export function getObjectValue(object: Record<string, any> | undefined, path: (string | number)[] | string, defaultValue?: any): any {
  if (typeof path === 'string') {
    path = path.split('.').map((key) => {
      const numKey = Number(key);
      return Number.isNaN(numKey) ? key : numKey;
    });
  }

  let result: any = object;
  for (const key of path) {
    if (result === undefined || result === null) {
      return defaultValue;
    }

    result = result[key];
  }

  return result ?? defaultValue;
}

/**
 * Object.keys with strict typing
 * @param obj - Object value
 * @returns Array of string
 */
export function keysOf<T extends object>(obj: T): (keyof T)[] {
  return Object.keys(obj) as (keyof T)[];
}

/**
 * Parse JSON
 * @param val
 * @param errorValue
 */
export const parseJSON = <T = any, D = null>(val: any, errorValue?: D): T | D => {
  try {
    return JSON.parse(val) as T;
  }
  catch {
    return (errorValue === undefined ? null : errorValue) as T | D;
  }
};
