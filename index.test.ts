import { getIPRange } from './index';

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

const successResponsev6 = [
  '::ffff:102:304',
  '::ffff:102:305',
  '::ffff:102:306',
  '::ffff:102:307',
]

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
  it('should return an error if one of the IP addresses supplied is invalid', () => {
    const fn = () => getIPRange('abc', '192.168.0.1');
    expect(fn).toThrow();
  });

  it('should return an error if one of the IP addresses supplied is invalid', () => {
    const fn = () => getIPRange('192.168.0.1', 'abc');
    expect(fn).toThrow();
  });

  it('should return an error if one of the IP addresses is in CIDR notation', () => {
    const fn = () => getIPRange('10.1.128.0/29', '10.1.128.0');
    expect(fn).toThrow();
  });

  it('should return an error if one of the IP addresses is in CIDR notation', () => {
    const fn = () => getIPRange('10.1.128.0', '10.1.128.0/29');
    expect(fn).toThrow();
  });

  it('should return an error if one IP address has numbers which are too high', () => {
    const fn = () => getIPRange('192.168.1.134/256', '192.168.1.134');
    expect(fn).toThrow();
  });

  it('should return an error if one IP address has numbers which are too high', () => {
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

  it('should support hyphenated range in IPv5', () => {
    expect(getIPRange('::ffff:102:304-::ffff:102:307')).toEqual(successResponsev6);
  });

  it('should throw if the range is greater than 10000 default', () => {
    const throwFn = () => getIPRange('128.0.0.0/1');
    expect(throwFn).toThrow('Too many IPs in range. Total number: 2147483648. Max count is 10000, to increase, set the limit with the MAX_RANGE environment variable');
  });

  it('should throw if the range is greater than process.env.MAX_RANGE', () => {
    process.env.MAX_RANGE = '5000';

    const throwFn = () => getIPRange('128.0.0.0/1');
    expect(throwFn).toThrow('Too many IPs in range. Total number: 2147483648. Max count is 5000, to increase, set the limit with the MAX_RANGE environment variable');
  });

  it('should throw if process.env.MAX_RANGE is NaN', () => {
    process.env.MAX_RANGE = 'foo';

    const throwFn = () => getIPRange('128.0.0.0/1');
    expect(throwFn).toThrow('MAX_RANGE must be an integer');
  });
});

describe('range limits', () => {
  it('should reject an IPv6 CIDR range larger than the default limit', () => {
    const throwFn = () => getIPRange('2001:db8::/64');
    expect(throwFn).toThrow('Too many IPs in range. Total number: 18446744073709551616. Max count is 10000');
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

  it('should return an empty array when the first address is after the last', () => {
    expect(getIPRange('2001:db8::10', '2001:db8::1')).toEqual([]);
  });
});
