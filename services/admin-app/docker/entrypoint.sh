#!/bin/sh

set -eu
PUBLIC_ENV_PREFIX="${PUBLIC_ENV_PREFIX:-NEXT_PUBLIC_}"

replace_runtime_placeholders() {
  key="$1"
  value="$(printenv "$key" || true)"
  token="${key}_VALUE"

  if [ -z "$value" ]; then
    return 0
  fi

  escaped_value=$(printf '%s\n' "$value" | sed -e 's/[\/&]/\\&/g')
  find /app -type f \( -name "*.js" -o -name "*.mjs" -o -name "*.cjs" -o -name "*.html" \) \
    -exec sed -i "s|$token|$escaped_value|g" {} +
}

for key in $(env | cut -d= -f1 | grep "^${PUBLIC_ENV_PREFIX}" || true); do
  replace_runtime_placeholders "$key"
done

exec "$@"
