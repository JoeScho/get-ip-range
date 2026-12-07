## v4.1.0
- Add a `maxRange` option to `getIPRange`, which takes precedence over the `MAX_RANGE` environment variable
- Add `countIPs`, which returns the number of addresses in a range as a `bigint` without generating them
- A range whose first IP address comes after the last still returns an empty array, and now also logs an error with `console.error`
- A hyphenated range with more than two parts now throws. It used to ignore everything after the second part
- `MAX_RANGE` must be a positive integer. Values such as `10abc` or `-1` used to be accepted
- Spaces around the input are ignored
- Error messages say which part of the input is wrong
- Replace Travis CI with GitHub Actions, and TSLint with Biome. Upgrade TypeScript to 5 and Jest to 30
- Add `engines` to `package.json` (Node.js 12 or later)
- Remove the Coveralls config and the contributors list from the README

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
