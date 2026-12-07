# get-ip-range

Simple utility to convert either CIDR notation, a hyphenated IP range, or two IP addresses to an array of the range of IP addresses.

----

<a href="https://nodei.co/npm/get-ip-range/"><img src="https://nodei.co/npm/get-ip-range.png?downloads=true"></a>

[![CI](https://github.com/JoeScho/get-ip-range/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/JoeScho/get-ip-range/actions/workflows/ci.yml)[![ISC License](https://img.shields.io/badge/license-ISC-blue.svg?style=flat-square)](https://github.com/JoeScho/getIPRange/blob/main/LICENSE)

----

## Installation

```sh
$ npm i get-ip-range
```

Requires Node.js 12 or later.

----

## Accepted formats
### IPv4
* CIDR `"x.x.x.x/x"`
* Range `"x.x.x.x-x.x.x.x"`
* Two IPs `"x.x.x.x", "x.x.x.x"`

### IPv6
* CIDR `"x:x:x:x:x:x:x:x/x"`
* Range `"::x:x:x-::x:x:x"`
* Two IPs `"::x:x:x", "::x:x:x"`

**N.B. Shorthand IPv6 is supported**

----

## Usage
```ts
import { getIPRange } from 'get-ip-range';

const ipv4CIDR = getIPRange('192.168.1.134/29');
const ipv4Range = getIPRange('192.168.1.128-192.168.1.135');
const twoIPv4 = getIPRange('192.168.1.128', '192.168.1.135');

// All return:
[
  '192.168.1.128',
  '192.168.1.129',
  '192.168.1.130',
  '192.168.1.131',
  '192.168.1.132',
  '192.168.1.133',
  '192.168.1.134',
  '192.168.1.135',
]

const ipv6CIDR = getIPRange('0:0:0:0:0:ffff:102:304/126');
const ipv6Range = getIPRange('::ffff:102:304-::ffff:102:307');
const twoIPv6 = getIPRange('::ffff:102:304', '::ffff:102:307');

// All return:
[
  '::ffff:102:304',
  '::ffff:102:305',
  '::ffff:102:306',
  '::ffff:102:307',
]
```

Spaces around the input are ignored, so `'192.168.1.128 - 192.168.1.135'` also works.

### Limiting the range size

`getIPRange` throws if a range holds more than 10000 addresses. To change the limit for one call, pass the `maxRange` option:

```ts
getIPRange('10.0.0.0/18', { maxRange: 16384 });
getIPRange('10.0.0.1', '10.0.63.255', { maxRange: 16384 });
```

To change it for the whole process, set the `MAX_RANGE` environment variable. The `maxRange` option takes precedence over `MAX_RANGE`. Both must be positive integers.

### Counting a range

`countIPs` returns the number of addresses in a range as a `bigint`, without generating them. It accepts the same input as `getIPRange` and has no size limit.

```ts
import { countIPs } from 'get-ip-range';

countIPs('192.168.1.134/29'); // 8n
countIPs('2001:db8::/64'); // 18446744073709551616n
```

----

**Errors**

`getIPRange` and `countIPs` **throw an [error](https://nodejs.org/api/errors.html#errors_class_error)** when the input can't be used. The message says which part of the input is wrong. They throw when:

* an IP address is not valid
* a single IP address is given without a prefix length, such as `'10.0.0.1'` (use `'10.0.0.1/32'`)
* one of two IP addresses includes a prefix length
* two IP addresses are different versions
* a hyphenated range doesn't contain exactly two IP addresses
* the range holds more addresses than the limit (`getIPRange` only). The limit applies to IPv4 and IPv6, and the size is checked before any addresses are generated

If the first IP address comes after the last, the range is empty: `getIPRange` returns `[]`, `countIPs` returns `0n`, and both log an error with `console.error`.

----

## Security

The range is held in memory as an array of strings, so the limit sets how much memory one call can use. When the input comes from users, keep the limit as low as your use allows, or call `countIPs` first to check the size.

To report a vulnerability, use [GitHub private vulnerability reporting](https://github.com/JoeScho/get-ip-range/security/advisories/new) rather than a public issue.

