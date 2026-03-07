# kamal-turbo

Helper shell script to proxy Kamal commands in this monorepo and auto-resolve the deploy config by service.

## Usage

```sh
./kamal-turbo <service-or-prefix> <kamal-command> [kamal-args...]
```

## How it works

- Resolves service to `services/<service>/config/deploy.yml`
- Calls:

```sh
kamal <kamal-command> [kamal-args...] -c services/<resolved-service>/config/deploy.yml
```

## Supported services

- `admin-app`
- `users-service`
- `payments-service`
- `logistics-service`
- `announcements-service`
- `notifications-service`
- `escrow-sales-service`

## Prefix resolution

- Exact service name: accepted
- Prefix matching exactly one service: accepted
- Prefix matching multiple services: error (ambiguous)
- Prefix matching no service: error (not found)

Examples:

```sh
./kamal-turbo payments-service deploy
./kamal-turbo pay deploy --version abc123
./kamal-turbo a deploy   # fails (ambiguous)
./kamal-turbo zz deploy  # fails (no match)
```

## Forbidden options

`-c`, `--config-file`, and `--config-file=...` are rejected explicitly.
Config selection is managed by `kamal-turbo`.
