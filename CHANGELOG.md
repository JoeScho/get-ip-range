## v4.0.2
- Fix: IPv6 ranges now respect the `MAX_RANGE` limit. Previously an IPv6 range was not size-checked, and an IPv6 CIDR such as `2001:db8::/122` could loop until the process ran out of memory
- Fix: the range size is now the number of addresses in the range (it was one fewer), so a range of `MAX_RANGE + 1` addresses is rejected and the error message reports the correct total
- Fix: an empty `MAX_RANGE` environment variable uses the default limit
- Remove the `ip` dependency and upgrade `ip-address` to v10, which resolves the published advisories against both. Requires Node.js 12 or later
- Include the TypeScript declarations (`lib/index.d.ts`) in the published package

## v4.0.0
- Set default limit of 10000 IPs in range to avoid out of memory exception (can be overridden with `MAX_RANGE` environment variable)

## v3.0.0
- Refactor to TypeScript
- New error messages introduced
- Export { `getIPRange` }

## v2.1.1
- Fix error message

## v2.1.0
- Remove debugger

## v2.0.0
- IPv6 Support
- Hyphenated range support
