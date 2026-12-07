# Turbine

[Bobine](https://github.com/hazae41/bobine) over HTTP and WebSocket

```bash
deno install -A --global npm:@hazae41/turbine --name turbine
```

[**📦 NPM**](https://www.npmjs.com/package/@hazae41/turbine)

## Usage

```bash
turbine serve ./local --port=80
```

## Development

```bash
deno install -A --global ./src/bin.ts --name turbine --config ./deno.json -f --min-dep-age 0
```