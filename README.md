# Daily Focus | Minimalist Job Task List

Daily Focus is a premium, minimalist daily task management application designed for running locally on your PC. It uses a modern dark glassmorphic design system and stores your tasks privately in your browser's local storage.

## Key Features

- **High-Level Tasks**: Set your main goals for the day with clean titles and short descriptions.
- **Tree-Structured Subtasks**: Break down tasks into actionable subtasks. Progress cascades dynamically.
- **Daily Focus Dashboard**: Real-time progress trackers featuring a circular SVG indicator, custom stats, and overall progress meters.
- **Clean Slate "New Day" Reset**: Choose to archive completed work and carry unfinished tasks forward, or clear everything for a fresh start.
- **Filter Views**: Instantly view all tasks, active tasks, or completed tasks.
- **Multiple Visual Themes**: Toggle on the fly between five premium visual styles: Midnight Indigo (Default), Nordic Aurora (Calming Teal), Sunset Amber (Warm Rose/Amber), Cyberpunk Neon (High-Contrast Pink/Cyan), and Alabaster Glass (Light Theme). Selected theme persists across sessions.
- **Pomodoro Focus Timer**: Start a 20-minute countdown session for any task or subtask. Toggles play/pause, updates tab titles dynamically, plays a synthesized chime sound on expiration, and asks if the task was completed. Includes automatic elapsed time recovery across tab reloads/closes.
- **Privacy First**: Zero databases or servers required—all tasks are saved strictly inside your local browser storage.

---

## How to Run the App

You can run this app in two ways:

### Method 1: Using the Vite Dev Server (Recommended)

This method boots a dev server that automatically opens the app in your browser on `http://localhost:3000`.

1. Open a terminal in the project directory:
   ```bash
   f:\AntiGravityWorkspace\DailyTaskList
   ```
2. Install the lightweight development dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```

*(Note: On Windows PowerShell, if execution policy blocks npm scripts, run using the command prompt `cmd` or bypass policy using `powershell -ExecutionPolicy Bypass -Command "npm run dev"`)*

### Method 2: Direct Launch (No Node.js Required)

Since this is a client-side vanilla web app, you can run it directly:

1. Navigate to the project folder on your PC:
   ```
   f:\AntiGravityWorkspace\DailyTaskList
   ```
2. Double-click `index.html` to open the application in your default web browser.
3. (Alternatively) Run a simple static HTTP server, for example:
   - Python: `python -m http.server 8000`
   - Node: `npx http-server`
