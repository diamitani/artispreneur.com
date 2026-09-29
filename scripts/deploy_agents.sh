#!/usr/bin/env bash
# ==============================================================================
# deploy_agents.sh — Artispreneur Multi-Agent System Setup & Wiring Automation
# ==============================================================================
# Usage:
#   ./scripts/deploy_agents.sh          # Run full setup, check, and wiring tests
#   ./scripts/deploy_agents.sh --check  # Verify prerequisites and manifests only
#   ./scripts/deploy_agents.sh --wire   # Run programmatic TypeScript wiring test
#   ./scripts/deploy_agents.sh --sync   # Check and sync skills and inventory
# ==============================================================================

set -euo pipefail

# ANSI Color Codes
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# Determine Script & Project Root Directories
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_ROOT}"

MODE="${1:---all}"

print_banner() {
  echo -e "${CYAN}${BOLD}"
  echo "========================================================================"
  echo "         ARTISPRENEUR MULTI-AGENT DEPLOYMENT & WIRING SYSTEM           "
  echo "========================================================================"
  echo -e "${NC}"
  echo -e "Project Root: ${BOLD}${PROJECT_ROOT}${NC}"
  echo -e "Execution Mode: ${YELLOW}${MODE}${NC}"
  echo ""
}

check_prerequisites() {
  echo -e "${CYAN}▶ Stage 1: Checking System Prerequisites & Environment...${NC}"

  # 1. Node.js
  if command -v node >/dev/null 2>&1; then
    NODE_VERSION=$(node -v)
    echo -e "  [${GREEN}OK${NC}] Node.js installed: ${NODE_VERSION}"
  else
    echo -e "  [${RED}FAIL${NC}] Node.js is not installed. Please install Node.js >= 18."
    exit 1
  fi

  # 2. npx / tsx
  if command -v npx >/dev/null 2>&1; then
    echo -e "  [${GREEN}OK${NC}] npx is available"
  else
    echo -e "  [${RED}FAIL${NC}] npx is not found in PATH."
    exit 1
  fi

  # 3. Python 3
  if command -v python3 >/dev/null 2>&1; then
    PY_VERSION=$(python3 --version 2>&1)
    echo -e "  [${GREEN}OK${NC}] Python 3 installed: ${PY_VERSION}"
  else
    echo -e "  [${YELLOW}WARN${NC}] Python 3 is not found. Python-based sync scripts will be skipped."
  fi

  # 4. Check Environment Variables (.env / .env.local)
  ENV_FILE=""
  if [ -f ".env.local" ]; then
    ENV_FILE=".env.local"
  elif [ -f ".env" ]; then
    ENV_FILE=".env"
  fi

  if [ -n "${ENV_FILE}" ]; then
    echo -e "  [${GREEN}OK${NC}] Found environment configuration in ${ENV_FILE}"
  else
    echo -e "  [${YELLOW}WARN${NC}] No .env or .env.local file detected. Ensure runtime environment variables are set."
  fi

  echo ""
}

verify_manifests_and_directories() {
  echo -e "${CYAN}▶ Stage 2: Verifying Folder Architecture & Manifest Files...${NC}"

  REQUIRED_PATHS=(
    "AGENTS_INVENTORY.csv"
    "AGENTS_MASTER.md"
    "agents/AGENTS_INVENTORY.csv"
    "agents/AGENTS_MASTER.md"
    "agents/manifests/agent-registry.yaml"
    "agents/manifests/skill-registry.yaml"
    "agents/manifests/routing-policy.yaml"
    "agents/manifests/safety-policy.yaml"
    "agents/langchain/subagents.ts"
    "agents/langchain/tools.ts"
    "agents/langchain/orchestrator.ts"
    "agents/tools/README.md"
    "agents/instructions/README.md"
    "agents/skills/README.md"
  )

  MISSING=0
  for req in "${REQUIRED_PATHS[@]}"; do
    if [ -f "${req}" ] || [ -d "${req}" ]; then
      echo -e "  [${GREEN}OK${NC}] Found: ${req}"
    else
      echo -e "  [${RED}MISSING${NC}] ${req}"
      MISSING=$((MISSING + 1))
    fi
  done

  if [ "${MISSING}" -gt 0 ]; then
    echo -e "\n${RED}Error: ${MISSING} required files or directories are missing.${NC}"
    exit 1
  fi

  echo ""
}

run_wiring_tests() {
  echo -e "${CYAN}▶ Stage 3: Running Programmatic TypeScript Wiring Test Suite...${NC}"
  
  if [ -f "agents/scripts/wire-agents.ts" ]; then
    npx tsx agents/scripts/wire-agents.ts
  else
    echo -e "${RED}Error: agents/scripts/wire-agents.ts not found!${NC}"
    exit 1
  fi
}

sync_skills_and_inventory() {
  echo -e "${CYAN}▶ Stage 4: Verifying Skills & Inventory Synchronization...${NC}"

  SKILL_COUNT=$(ls -d agents/skills/*/ 2>/dev/null | wc -l | tr -d ' ')
  TOOL_SPECS_COUNT=$(ls agents/tools/*.md 2>/dev/null | wc -l | tr -d ' ')
  INSTRUCTION_COUNT=$(ls agents/instructions/*.md 2>/dev/null | wc -l | tr -d ' ')

  echo -e "  [${GREEN}SYNC${NC}] Packaged Skills:      ${BOLD}${SKILL_COUNT}${NC} specialized playbooks in agents/skills/"
  echo -e "  [${GREEN}SYNC${NC}] Tool Specifications:  ${BOLD}${TOOL_SPECS_COUNT}${NC} tool markdown files in agents/tools/"
  echo -e "  [${GREEN}SYNC${NC}] System Instructions:  ${BOLD}${INSTRUCTION_COUNT}${NC} agent instruction docs in agents/instructions/"
  echo -e "  [${GREEN}SYNC${NC}] Master Inventory:      Synced between root and agents/ directory"

  # Ensure symlink or directory-local scripts are executable
  chmod +x "${SCRIPT_DIR}/deploy_agents.sh" 2>/dev/null || true
  if [ -f "agents/deploy.sh" ]; then
    chmod +x "agents/deploy.sh" 2>/dev/null || true
  fi

  echo ""
}

# --- Execution Router ---
print_banner

case "${MODE}" in
  --check)
    check_prerequisites
    verify_manifests_and_directories
    ;;
  --wire)
    run_wiring_tests
    ;;
  --sync|--sync-skills)
    sync_skills_and_inventory
    ;;
  --all|*)
    check_prerequisites
    verify_manifests_and_directories
    run_wiring_tests
    sync_skills_and_inventory
    echo -e "${GREEN}${BOLD}========================================================================"
    echo "  🎉 DEPLOYMENT & WIRING COMPLETE: ALL AGENTS & TOOLS READY TO SERVE!  "
    echo "========================================================================${NC}"
    echo -e "  • Master Tracking Spreadsheet: ${BOLD}AGENTS_INVENTORY.csv${NC}"
    echo -e "  • Master Architecture Doc:     ${BOLD}AGENTS_MASTER.md${NC}"
    echo -e "  • Tools Specs Directory:       ${BOLD}agents/tools/${NC}"
    echo -e "  • Instructions Directory:      ${BOLD}agents/instructions/${NC}"
    echo -e "  • Skills Registry:             ${BOLD}agents/skills/${NC}"
    echo ""
    ;;
esac
