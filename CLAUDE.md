# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI File Explorer is a cross-platform desktop file manager built with Electron + TypeScript + React + Tailwind CSS. It features a macOS Finder-like interface with AI assistant capabilities, behavior tracking, and intent inference.

## Commands

```bash
# Development
npm run dev              # Run dev server (Vite + Electron concurrently)
npm run dev:renderer     # Run only Vite dev server
npm run dev:main         # Run only Electron main process

# Building
npm run build            # Build both renderer and main
npm run dist             # Package for current platform
npm run dist:mac         # Package macOS DMG

# Testing
npm run test             # Run all tests
npm run test claude-sdk  # Claude Agent SDK integration tests
npm run test ai-settings # AI settings persistence tests
npm run test behavior-queue    # Behavior queue/prompt generation tests
npm run test behavior2intent   # Behavior2Intent API tests
npm run test annotation-csv    # Annotation CSV writing tests
```

## Architecture

**Two-process Electron architecture:**
- `src/main/` - Electron main process (Node.js)
  - `main.ts` - Window management, IPC handlers, file system operations
  - `preload.ts` - Context bridge exposing IPC API to renderer
  - `services/behaviorPromptService.ts` - Behavior-to-prompt conversion
- `src/renderer/` - React frontend (Chromium)
  - `store/useFileStore.ts` - Zustand state management (single source of truth)
  - `components/` - React components (views, modals, panels)
- `src/shared/types.ts` - Shared TypeScript types

**State Management:**
- Zustand store in `useFileStore.ts` handles all renderer state
- Behavior window is a fixed-size (10 items) circular buffer
- Electron Store for persistent AI settings

**AI Integration:**
- Behavior tracking pipeline: User actions → API endpoint → Intent suggestions
- Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`) for file system AI tasks
- Dual modes: Inference (AI suggestions) or Annotation (manual labeling)

**IPC Communication:**
- File operations: `read-directory`, `create-directory`, `delete-item`, `move-to-trash`, etc.
- AI/Behavior: `record-global-behavior`, `push-behaviors`, `invoke-claude-agent`
- Settings: `save-ai-settings`, `get-ai-settings`
- Events from main to renderer: `global-behaviors-updated`, `behavior-prompt-updated`, `files-changed`

## TypeScript Configuration

- `tsconfig.json` - Renderer (ES2020, ESNext modules)
- `tsconfig.main.json` - Main process (ES2020, CommonJS)
- Path alias: `@/*` → `src/*`

## Environment Variables

Required in `.env`:
```
BASE_URL=           # API endpoint for Claude/LLM
API_KEY=            # API key for Claude
MODEL_NAME=         # Model name (e.g., ark-code-latest)
BEHAVIOR_API_TOKEN= # Token for behavior2intent API endpoint
```

## Key Technologies

- Electron 28, React 18, TypeScript 5.3, Vite 5
- Zustand for state management
- HeroUI + Tailwind CSS for UI
- Claude Agent SDK for AI integration
- basic-ftp for FTP/SFTP connections
