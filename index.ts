import { Address4, Address6 } from 'ip-address';

const DEFAULT_MAX_RANGE = 10000;

export interface IPRangeOptions {
  /**
   * The largest number of IP addresses getIPRange will return. Takes
   * precedence over the MAX_RANGE environment variable. Defaults to 10000.
   */
  maxRange?: number;
}

type ParsedAddress = { version: 4; address: Address4 } | { version: 6; address: Address6 };

interface ParsedRange {
  version: 4 | 6;
  start: bigint;
  end: bigint;
}

// Quote user input in error messages, cut short so that a long input cannot
// produce a long message.
const show = (input: string): string =>
  JSON.stringify(input.length > 64 ? `${input.slice(0, 64)}...` : input);

const parseAddress = (input: string): ParsedAddress => {
  try {
    return { version: 4, address: new Address4(input) };
  } catch {
    // Not IPv4: try IPv6
  }

  try {
    return { version: 6, address: new Address6(input) };
  } catch {
    throw new Error(`${show(input)} is not a valid IPv4 or IPv6 address or CIDR range`);
  }
};

const hasPrefix = (parsed: ParsedAddress): boolean => Boolean(parsed.address.parsedSubnet);

const rejectPrefix = (input: string, parsed: ParsedAddress): void => {
  if (hasPrefix(parsed)) {
    throw new Error(
      `${show(input)} includes a prefix length. A range given as two IP addresses cannot use CIDR notation`,
    );
  }
};

const parsePair = (firstInput: string, lastInput: string): ParsedRange => {
  const first = parseAddress(firstInput);
  const last = parseAddress(lastInput);

  rejectPrefix(firstInput, first);
  rejectPrefix(lastInput, last);

  if (first.version !== last.version) {
    throw new Error(`${show(firstInput)} and ${show(lastInput)} are different IP versions`);
  }

  const start = first.address.bigInt();
  const end = last.address.bigInt();

  // Kept as an empty range rather than an error, so that callers relying on
  // the 4.0 behaviour (an empty array) are not broken.
  if (end < start) {
    console.error(
      `get-ip-range: the first IP address ${show(firstInput)} comes after the last ${show(lastInput)}, so the range is empty`,
    );
  }

  return { version: first.version, start, end };
};

const parseRange = (ip1: string, ip2?: string): ParsedRange => {
  const input = ip1.trim();

  //
  // Two IPs
  //
  if (ip2) {
    return parsePair(input, ip2.trim());
  }

  //
  // Hyphenated Range
  //
  if (input.indexOf('-') !== -1) {
    const parts = input.split('-');
    if (parts.length !== 2) {
      throw new Error(
        `${show(input)} is not a valid range. A hyphenated range must contain exactly two IP addresses`,
      );
    }
    return parsePair(parts[0].trim(), parts[1].trim());
  }

  //
  // CIDR
  //
  const parsed = parseAddress(input);
  if (!hasPrefix(parsed)) {
    throw new Error(
      `${show(input)} is a single IP address. Supply a CIDR range, a hyphenated range or two IP addresses`,
    );
  }

  return {
    version: parsed.version,
    start: parsed.address.startAddress().bigInt(),
    end: parsed.address.endAddress().bigInt(),
  };
};

const isPositiveInteger = (value: number): boolean => Number.isSafeInteger(value) && value > 0;

const getMaxRange = (options: IPRangeOptions): number => {
  if (options.maxRange !== undefined) {
    if (!isPositiveInteger(options.maxRange)) {
      throw new Error('maxRange must be a positive integer');
    }
    return options.maxRange;
  }

  const env = (process.env.MAX_RANGE || '').trim();
  if (!env) {
    return DEFAULT_MAX_RANGE;
  }

  if (!/^\d+$/.test(env) || !isPositiveInteger(Number(env))) {
    throw new Error('MAX_RANGE must be a positive integer');
  }

  return Number(env);
};

// The number of addresses in a range, or 0 when the first comes after the last.
const rangeSize = ({ start, end }: ParsedRange): bigint =>
  end < start ? BigInt(0) : end - start + BigInt(1);

const formatAddress = (version: 4 | 6, value: bigint): string =>
  version === 4
    ? Address4.fromBigInt(value).correctForm()
    : Address6.fromBigInt(value).correctForm();

/**
 * Returns how many IP addresses are in a range, without generating them.
 * Accepts the same input as getIPRange, and throws if the input is not valid.
 */
function countIPs(range: string): bigint;
function countIPs(ip1: string, ip2: string): bigint;
function countIPs(ip1: string, ip2?: string): bigint {
  return rangeSize(parseRange(ip1, ip2));
}

/**
 * Returns every IP address in a range given in CIDR notation, as a hyphenated
 * range, or as two IP addresses. Throws if the input is not valid or the range
 * holds more addresses than the limit.
 */
function getIPRange(range: string, options?: IPRangeOptions): string[];
function getIPRange(ip1: string, ip2?: string, options?: IPRangeOptions): string[];
function getIPRange(
  ip1: string,
  ip2OrOptions?: string | IPRangeOptions,
  maybeOptions?: IPRangeOptions,
): string[] {
  const ip2 = typeof ip2OrOptions === 'string' ? ip2OrOptions : undefined;
  const options = (typeof ip2OrOptions === 'object' && ip2OrOptions) || maybeOptions || {};

  const maxRange = getMaxRange(options);
  const range = parseRange(ip1, ip2);
  const { version, start, end } = range;
  const total = rangeSize(range);

  // Check the size before generating anything, to prevent DoS
  if (total > BigInt(maxRange)) {
    throw new Error(
      `Too many IPs in range. Total number: ${total}. Max count is ${maxRange}, to increase, set the maxRange option or the MAX_RANGE environment variable`,
    );
  }

  const ips: string[] = [];
  for (let current = start; current <= end; current += BigInt(1)) {
    ips.push(formatAddress(version, current));
  }

  return ips;
}

export { countIPs, getIPRange };
