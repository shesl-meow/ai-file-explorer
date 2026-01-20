# AI File Explorer

[English](README.md) | [中文](README.zh-CN.md)

A cross-platform file manager that predicts your next action through network-based intent recognition, with execution powered by Claude Agent SDK.

## Overview

AI File Explorer predicts what you want to do next by learning from your file management patterns. Built with **Claude Agent SDK**, it analyzes your actions and suggests next steps before you ask.

![AI File Explorer Demo](./demo_screenshot.png)

### Key Capabilities
- **Intent Prediction** - Learns from your file operations and suggests what you likely want to do next
- **Smart Recommendations** - Provides contextual suggestions based on your action patterns
- **Multi-Location Support** - Works with local drives, remote servers (FTP/SFTP/SMB), and cloud storage
- **Private & Secure** - Only analyzes action patterns; file contents never sent to external servers
- **Cross-Platform** - Native experience on macOS, Windows, and Linux

## Core Features

### File Management Capabilities
- **Local File Browsing** - Browse and navigate your local file system with ease
- **File Operations** - Create, rename, delete, copy, cut, and paste files and folders
- **Home Directory Access** - Quick access to user home directory on application launch
- **Drag & Drop Support** - Native drag-and-drop functionality for file operations
- **Search & Navigation** - Navigate between directories with forward/backward history

### Multiple View Modes for Different Workflows
- **Icon View** - Visual thumbnail-based file browsing
- **List View** - Detailed file information in columnar format
- **Column View** - macOS Finder-style column navigation

### Tab & Window Management System
- **Multi-Tab Interface** - Open multiple locations in tabs within a single window
- **Multiple Windows** - Create separate windows for side-by-side file management
- **Window State Preservation** - Maintains your layout across sessions

### Remote Server Connectivity
- **FTP Support** - Connect and browse FTP servers
- **SFTP Support** - Secure file transfer protocol connections
- **SMB Support** - Windows network share access

### AI Assistant Panel
- **Real-time Suggestions** - See predictive recommendations based on your file operations
- **Action History** - View recent actions and how they were interpreted
- **One-Click Actions** - Apply AI suggestions with a single click
- **Manual Annotations** - Optionally label your actions to improve learning
- **CSV Export** - Export behavior data for analysis or training
- **Settings** - Control suggestion aggressiveness

## How It Works

AI File Explorer learns from your file operations through these steps:

1. **Action Capture** - Records every file operation (create, move, copy, delete, rename)
2. **Pattern Analysis** - Identifies common workflows from your action sequences
3. **Intent Recognition** - Understands what you're trying to accomplish
4. **Suggestions** - Predicts your next likely action and suggests it with one-click execution

### Use Cases

- **Developers** - Recognizes project setup patterns and suggests standard directory structures
- **Content Creators** - Suggests photo organization by date/event based on your import patterns
- **System Administrators** - Learns backup and maintenance workflows, suggests optimizations
- **Everyone** - Adapts to your folder organization style and suggests consistent structures

## FAQ

**Q: How does intent prediction work?**
A: Records file operations in a rolling buffer of your last 10 actions. Analyzes sequences to identify patterns and predict your next likely action. Only action types and patterns are analyzed—no file contents are sent.

**Q: Can I disable behavior tracking?**
A: Yes, in settings. You'll still have a full file manager, but without AI suggestions. You can also clear history anytime.

**Q: Is my data private?**
A: Your file contents never leave your computer. Only operation patterns are sent to Claude for analysis, and they're not stored permanently.

**Q: Does it work offline?**
A: File browsing works offline, but AI features require internet connection to Claude API.

**Q: What platforms are supported?**
A: macOS, Windows, and Linux with identical functionality.

**Q: Can I connect to remote servers?**
A: Yes, each tab can independently connect to FTP/SFTP/SMB servers.

**Q: Can I customize suggestion sensitivity?**
A: Yes, control it in settings from minimal to aggressive.

## License

MIT License - See [LICENSE](LICENSE) file for details
