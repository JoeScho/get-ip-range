import { Address4, Address6 } from 'ip-address';

const DEFAULT_MAX_RANGE = 10000;

type Address = Address4 | Address6;

const getIPv4 = (ip: string): Address4 | null => {
  try {
    return new Address4(ip);
  } catch (err) {
    return null;
  }
};

const getIPv6 = (ip: string): Address6 | null => {
  try {
    return new Address6(ip);
  } catch (err) {
    return null;
  }
};

const getMaxRange = (): number => {
  if (!process.env.MAX_RANGE) {
    return DEFAULT_MAX_RANGE;
  }

  const maxRange = parseInt(process.env.MAX_RANGE, 10);
  if (isNaN(maxRange)) {
    throw new Error('MAX_RANGE must be an integer');
  }

  return maxRange;
};

// Works out the size of the range with BigInt arithmetic and rejects it before
// anything is allocated, so that IPv4 and IPv6 ranges share the same limit.
const getRange = (
  first: Address,
  last: Address,
  fromBigInt: (value: bigint) => Address,
  maxRange: number,
): string[] => {
  const start = first.bigInt();
  const end = last.bigInt();

  if (end < start) {
    return [];
  }

  const total = end - start + BigInt(1);

  // Prevent DoS
  if (total > BigInt(maxRange)) {
    throw new Error(`Too many IPs in range. Total number: ${total}. Max count is ${maxRange}, to increase, set the limit with the MAX_RANGE environment variable`);
  }

  const ips: string[] = [];
  for (let current = start; current <= end; current += BigInt(1)) {
    ips.push(fromBigInt(current).correctForm());
  }

  return ips;
};

const getRangev4 = (first: Address4, last: Address4, maxRange: number) =>
  getRange(first, last, Address4.fromBigInt, maxRange);

const getRangev6 = (first: Address6, last: Address6, maxRange: number) =>
  getRange(first, last, Address6.fromBigInt, maxRange);

const isSingleAddress = (ip: Address | null): boolean => Boolean(ip) && !ip!.parsedSubnet;

const isCIDR = (ip: Address | null): boolean => Boolean(ip && ip.parsedSubnet);

const isRange = (ipRange: string): boolean => ipRange.indexOf('-') !== -1;

const getIPRange = (ip1: string, ip2?: string): string[] => {
  const maxRange = getMaxRange();

  const ip1v4 = getIPv4(ip1);
  const ip1v6 = getIPv6(ip1);

  //
  // Two IPs
  //
  if (ip2) {
    // IPv4
    const ip2v4 = getIPv4(ip2);
    if (isSingleAddress(ip1v4) && isSingleAddress(ip2v4)) {
      return getRangev4(ip1v4!, ip2v4!, maxRange);
    }

    // IPv6
    const ip2v6 = getIPv6(ip2);
    if (isSingleAddress(ip1v6) && isSingleAddress(ip2v6)) {
      return getRangev6(ip1v6!, ip2v6!, maxRange);
    }

    // IPs do not match version, or are invalid
    throw new Error('Cannot get range of two IPs if they are not both valid and the same version');
  }

  //
  // CIDR
  //
  if (isCIDR(ip1v4)) {
    return getRangev4(ip1v4!.startAddress(), ip1v4!.endAddress(), maxRange);
  }

  if (isCIDR(ip1v6)) {
    return getRangev6(ip1v6!.startAddress(), ip1v6!.endAddress(), maxRange);
  }

  //
  // Hyphenated Range
  //
  if (isRange(ip1)) {
    const [firstAddress, lastAddress] = ip1.split('-');
    return getIPRange(firstAddress, lastAddress);
  }

  // Did not match any of the above
  throw new Error('IP supplied is not valid');
};

export { getIPRange };
