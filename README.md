# Rubik Cube Solve Timer

A web application for timing Rubik's cube solves with step tracking, statistics, and performance graphs.

## Features

- **Multi-size Support**: Track times for 4x4 through 11x11 cubes
- **Step Timing**: Split times for Centers, Edges, and 3x3 phases
- **Statistics**: View averages and recent solves
- **Performance Graph**: Visualize individual times or daily averages
- **Light/Dark Mode**: Toggle between themes
- **Persistent Storage**: Saves all data to local JSON file

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```

3. Open your browser to `http://localhost:3000`

## Usage

- Select your cube size from the dropdown
- Click "Start" to begin timing
- Click "Split" to mark completion of each phase (Centers → Edges → 3x3)
- View your statistics and performance graph below
- Use the theme toggle in the top-right corner

## Data Storage

All solve data is stored in `project/database.json` and persists between sessions.