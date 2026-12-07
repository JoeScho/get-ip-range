import { countIPs, getIPRange } from './index';

beforeEach(() => {
  delete process.env.MAX_RANGE;
});

const successResponsev4 = [
  '192.168.1.128',
  '192.168.1.129',
  '192.168.1.130',
  '192.168.1.131',
  '192.168.1.132',
  '192.168.1.133',
  '192.168.1.134',
  '192.168.1.135',
];

const successResponsev6 = ['::ffff:102:304', '::ffff:102:305', '::ffff:102:306', '::ffff:102:307'];

describe('convert', () => {
  describe('for cidr notation', () => {
    it('should return an error if the IP address supplied is invalid', () => {
      const fn = () => getIPRange('abc');
      expect(fn).toThrow();
    });

    it('should return an error if the IP address is not in CIDR notation', () => {
      const fn = () => getIPRange('10.1.128.0');
      expect(fn).toThrow();
    });

    it('should return an error if the IP address uses numbers which are too high', () => {
      const fn = () => getIPRange('192.168.1.134/256');
      expect(fn).toThrow();
    });

    it('should return an array of IP addresses within the specified range', () => {
      expect(getIPRange('192.168.1.134/29')).toEqual(successResponsev4);
    });

    it('should support IPv6', () => {
      expect(getIPRange('0:0:0:0:0:ffff:102:304/126')).toEqual(successResponsev6);
    });
  });
});

describe('for two IP addresses', () => {
  it('should return an error if the first IP address supplied is invalid', () => {
    const fn = () => getIPRange('abc', '192.168.0.1');
    expect(fn).toThrow();
  });

  it('should return an error if the second IP address supplied is invalid', () => {
    const fn = () => getIPRange('192.168.0.1', 'abc');
    expect(fn).toThrow();
  });

  it('should return an error if the first IP address is in CIDR notation', () => {
    const fn = () => getIPRange('10.1.128.0/29', '10.1.128.0');
    expect(fn).toThrow();
  });

  it('should return an error if the second IP address is in CIDR notation', () => {
    const fn = () => getIPRange('10.1.128.0', '10.1.128.0/29');
    expect(fn).toThrow();
  });

  it('should return an error if the first IP address has numbers which are too high', () => {
    const fn = () => getIPRange('192.168.1.134/256', '192.168.1.134');
    expect(fn).toThrow();
  });

  it('should return an error if the second IP address has numbers which are too high', () => {
    const fn = () => getIPRange('192.168.1.134', '192.168.1.134/256');
    expect(fn).toThrow();
  });

  it('should return an array of IP addresses within the specified range', () => {
    expect(getIPRange('192.168.1.128', '192.168.1.135')).toEqual(successResponsev4);
  });

  it('should support IPv6', () => {
    expect(getIPRange('::ffff:102:304', '::ffff:102:307')).toEqual(successResponsev6);
  });

  it('should support hyphenated range in IPv4', () => {
    expect(getIPRange('192.168.1.128-192.168.1.135')).toEqual(successResponsev4);
  });

  it('should support hyphenated range in IPv6', () => {
    expect(getIPRange('::ffff:102:304-::ffff:102:307')).toEqual(successResponsev6);
  });

  it('should throw if the range is greater than 10000 default', () => {
    const throwFn = () => getIPRange('128.0.0.0/1');
    expect(throwFn).toThrow(
      'Too many IPs in range. Total number: 2147483648. Max count is 10000, to increase, set the maxRange option or the MAX_RANGE environment variable',
    );
  });

  it('should throw if the range is greater than process.env.MAX_RANGE', () => {
    process.env.MAX_RANGE = '5000';

    const throwFn = () => getIPRange('128.0.0.0/1');
    expect(throwFn).toThrow(
      'Too many IPs in range. Total number: 2147483648. Max count is 5000, to increase, set the maxRange option or the MAX_RANGE environment variable',
    );
  });

  it('should throw if process.env.MAX_RANGE is NaN', () => {
    process.env.MAX_RANGE = 'foo';

    const throwFn = () => getIPRange('128.0.0.0/1');
    expect(throwFn).toThrow('MAX_RANGE must be a positive integer');
  });
});

describe('range limits', () => {
  it('should reject an IPv6 CIDR range larger than the default limit', () => {
    const throwFn = () => getIPRange('2001:db8::/64');
    expect(throwFn).toThrow(
      'Too many IPs in range. Total number: 18446744073709551616. Max count is 10000',
    );
  });

  it('should reject the whole IPv6 address space', () => {
    const throwFn = () => getIPRange('::/0');
    expect(throwFn).toThrow('Total number: 340282366920938463463374607431768211456.');
  });

  it('should reject a large range of two IPv6 addresses', () => {
    const throwFn = () => getIPRange('2001:db8::', '2001:db8::ffff:ffff');
    expect(throwFn).toThrow('Too many IPs in range. Total number: 4294967296.');
  });

  it('should reject a large hyphenated IPv6 range', () => {
    const throwFn = () => getIPRange('2001:db8::-2001:db8::1:0');
    expect(throwFn).toThrow('Too many IPs in range. Total number: 65537.');
  });

  it('should apply MAX_RANGE to IPv6 ranges', () => {
    process.env.MAX_RANGE = '32';
    const throwFn = () => getIPRange('2001:db8::/122');
    expect(throwFn).toThrow('Too many IPs in range. Total number: 64. Max count is 32');
  });

  it('should return every address in a small IPv6 range with high-order bits set', () => {
    const range = getIPRange('2001:db8::/122');
    expect(range).toHaveLength(64);
    expect(range[0]).toEqual('2001:db8::');
    expect(range[1]).toEqual('2001:db8::1');
    expect(range[63]).toEqual('2001:db8::3f');
    expect(new Set(range).size).toEqual(64);
  });

  it('should return a range of exactly MAX_RANGE addresses', () => {
    process.env.MAX_RANGE = '8';
    expect(getIPRange('192.168.1.134/29')).toEqual(successResponsev4);
  });

  it('should reject a range of one more than MAX_RANGE addresses', () => {
    process.env.MAX_RANGE = '7';
    const throwFn = () => getIPRange('192.168.1.134/29');
    expect(throwFn).toThrow('Too many IPs in range. Total number: 8. Max count is 7');
  });

  it('should use the default limit when MAX_RANGE is empty', () => {
    process.env.MAX_RANGE = '';
    const throwFn = () => getIPRange('128.0.0.0/1');
    expect(throwFn).toThrow('Max count is 10000');
  });
});

describe('input checks', () => {
  it('should reject a hyphenated range with more than two parts', () => {
    const throwFn = () => getIPRange('10.0.0.1-10.0.0.3-10.0.0.9');
    expect(throwFn).toThrow(
      '"10.0.0.1-10.0.0.3-10.0.0.9" is not a valid range. A hyphenated range must contain exactly two IP addresses',
    );
  });

  it('should return an empty array and log an error when the first IPv4 address is after the last', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(getIPRange('10.0.0.5', '10.0.0.1')).toEqual([]);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      'get-ip-range: the first IP address "10.0.0.5" comes after the last "10.0.0.1", so the range is empty',
    );
    log.mockRestore();
  });

  it('should return an empty array for a reversed hyphenated IPv6 range', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(getIPRange('2001:db8::10-2001:db8::1')).toEqual([]);
    expect(log).toHaveBeenCalledWith(
      'get-ip-range: the first IP address "2001:db8::10" comes after the last "2001:db8::1", so the range is empty',
    );
    log.mockRestore();
  });

  it('should not log an error for a range in order', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    getIPRange('10.0.0.1', '10.0.0.5');
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('should return a single address when the first and last are the same', () => {
    expect(getIPRange('10.0.0.1', '10.0.0.1')).toEqual(['10.0.0.1']);
  });

  it('should ignore spaces around a hyphenated range', () => {
    expect(getIPRange(' 192.168.1.128 - 192.168.1.135 ')).toEqual(successResponsev4);
  });

  it('should ignore spaces around two IP addresses', () => {
    expect(getIPRange(' ::ffff:102:304', '::ffff:102:307 ')).toEqual(successResponsev6);
  });

  it('should ignore spaces around a CIDR range', () => {
    expect(getIPRange(' 192.168.1.134/29 ')).toEqual(successResponsev4);
  });
});

describe('error messages', () => {
  it('should say when a single IP address is given without a prefix', () => {
    const throwFn = () => getIPRange('10.0.0.1');
    expect(throwFn).toThrow(
      '"10.0.0.1" is a single IP address. Supply a CIDR range, a hyphenated range or two IP addresses',
    );
  });

  it('should name the input that is not valid', () => {
    const throwFn = () => getIPRange('10.0.0.1', 'abc');
    expect(throwFn).toThrow('"abc" is not a valid IPv4 or IPv6 address or CIDR range');
  });

  it('should name the address that has a prefix length', () => {
    const throwFn = () => getIPRange('10.0.0.0/30', '10.0.0.9');
    expect(throwFn).toThrow(
      '"10.0.0.0/30" includes a prefix length. A range given as two IP addresses cannot use CIDR notation',
    );
  });

  it('should say when the two addresses are different IP versions', () => {
    const throwFn = () => getIPRange('10.0.0.1', '::1');
    expect(throwFn).toThrow('"10.0.0.1" and "::1" are different IP versions');
  });

  it('should shorten long input in error messages', () => {
    const input = 'a'.repeat(1000);
    const throwFn = () => getIPRange(input);
    expect(throwFn).toThrow(
      `"${'a'.repeat(64)}..." is not a valid IPv4 or IPv6 address or CIDR range`,
    );
  });
});

describe('MAX_RANGE', () => {
  it.each(['10abc', '-1', '0', '1.5', '99999999999999999999'])('should reject %p', (value) => {
    process.env.MAX_RANGE = value;
    const throwFn = () => getIPRange('10.0.0.0/30');
    expect(throwFn).toThrow('MAX_RANGE must be a positive integer');
  });

  it('should ignore spaces around the value', () => {
    process.env.MAX_RANGE = ' 4 ';
    expect(getIPRange('10.0.0.0/30')).toHaveLength(4);
  });
});

describe('maxRange option', () => {
  it('should apply to a CIDR range', () => {
    const throwFn = () => getIPRange('192.168.1.134/29', { maxRange: 7 });
    expect(throwFn).toThrow('Too many IPs in range. Total number: 8. Max count is 7');
  });

  it('should apply to two IP addresses', () => {
    const throwFn = () => getIPRange('2001:db8::', '2001:db8::ff', { maxRange: 100 });
    expect(throwFn).toThrow('Too many IPs in range. Total number: 256. Max count is 100');
  });

  it('should allow ranges above the default limit', () => {
    expect(getIPRange('10.0.0.0/18', { maxRange: 16384 })).toHaveLength(16384);
  });

  it('should take precedence over MAX_RANGE', () => {
    process.env.MAX_RANGE = '2';
    expect(getIPRange('192.168.1.134/29', { maxRange: 8 })).toEqual(successResponsev4);
  });

  it('should be used instead of an invalid MAX_RANGE', () => {
    process.env.MAX_RANGE = 'foo';
    expect(getIPRange('192.168.1.134/29', { maxRange: 8 })).toEqual(successResponsev4);
  });

  it.each([0, -1, 1.5, NaN, Infinity])('should reject %p', (maxRange) => {
    const throwFn = () => getIPRange('10.0.0.0/30', { maxRange });
    expect(throwFn).toThrow('maxRange must be a positive integer');
  });
});

describe('countIPs', () => {
  it('should count an IPv4 CIDR range', () => {
    expect(countIPs('192.168.1.134/29')).toEqual(BigInt(8));
  });

  it('should count a hyphenated range', () => {
    expect(countIPs('192.168.1.128-192.168.1.135')).toEqual(BigInt(8));
  });

  it('should count two IP addresses', () => {
    expect(countIPs('::ffff:102:304', '::ffff:102:307')).toEqual(BigInt(4));
  });

  it('should count ranges above the limit without generating them', () => {
    expect(countIPs('::/0')).toEqual(BigInt(2) ** BigInt(128));
  });

  it('should count a reversed range as 0', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(countIPs('10.0.0.5', '10.0.0.1')).toEqual(BigInt(0));
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });

  it('should throw for input that is not valid', () => {
    expect(() => countIPs('10.0.0.1')).toThrow('is a single IP address');
  });
});
