# Golf Score Calculator

A Next.js web application for tracking golf scores, managing players, calculating bets/wagers, and viewing round history.

Demo Link: https://jigeonpark.github.io/Golf-Score-Calculator/

## Features

- **Score Tracking (`ScoreTab.tsx`)**: Record and calculate round scores.
- **Player Management (`PlayerTab.tsx`)**: Add and manage participating players.
- **Bets & Wagers (`BetTab.tsx`)**: Calculate round bets and settlements.
- **History (`HistoryTab.tsx`)**: View past rounds and recorded activity.
- **Types & Utilities (`types.ts`, `utils.ts`)**: Shared TypeScript types and helper functions.

## Tech Stack

- **Framework**: Next.js (`app/layout.tsx`, `app/page.tsx`, `next.config.ts`)
- **Styling**: CSS / PostCSS (`app/globals.css`, `postcss.config.mjs`)
- **Language & Linting**: TypeScript (`tsconfig.json`), ESLint (`eslint.config.mjs`)
- **Deployment**: Firebase Hosting (`firebase.json`, `.firebaserc`)

## Project Structure

```text
├── app/
│   ├── components/
│   │   ├── BetTab.tsx
│   │   ├── HistoryTab.tsx
│   │   ├── PlayerTab.tsx
│   │   └── ScoreTab.tsx
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   ├── types.ts
│   └── utils.ts
├── public/
├── firebase.json
├── .firebaserc
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Getting Started

### 1. Install Dependencies and Run Locally

```bash
npm install
npm run dev
```

### 2. Build for Production

```bash
npm run build
```

### 3. Deploy to Firebase

```bash
firebase use
firebase deploy --only hosting
```
