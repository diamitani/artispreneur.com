#!/usr/bin/env bash
# Shortcut to execute root deploy_agents.sh from inside agents/ directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec "${SCRIPT_DIR}/../scripts/deploy_agents.sh" "$@"
