# HomeSathi AI — Daily Home, Kitchen, Kids & Multilingual Voice Companion

A warm, daily-life AI web application built for homemakers and families, featuring **multilingual voice assistance**, **hands-free cooking & leftover rescue**, **kids learning & quizzes**, **family routine tracking**, and **innovative wellness & empowerment tools**.

## Key Features
- **Multilingual Voice Assistant (10 Languages)**: Speak and listen in **English, Hindi (हिन्दी), Bengali (বাংলা), Tamil (தமிழ்), Telugu (తెలుగు), Marathi (मराठी), Gujarati (ગુજરાતી), Spanish (Español), Arabic (العربية), and French (Français)** — including a **Continuous Kitchen Hands-Free Mode**.
- **Interactive AI Chat with Action Cards**: Returns clickable Recipe Cards, Kids Story + Quiz Cards, Routine Plans, and Smart Grocery Lists directly inside the chat.
- **Smart Kitchen**: Recipe Finder & Food Summary (with YouTube & cooking websites), Weekly 7-Day Tiffin & Meal Planner, Guest & Festival Mode, Pantry Staple Refill & Expiry Alerts, Voice Cook Mode, Fridge Photo Scan & Leftover Rescue, and Smart Grocery List.
- **Kids Learning Studio**: Age-grouped (`3-5`, `6-8`, `9-12`) story explanations, Snap Homework Photo scanner, multi-question interactive quizzes with a **Family Star Jar**, and 2-minute math flashcards.
- **Family Routines & Household Budget**: Morning-to-night task planner with assignee tags (`Me`, `Kids`, `Partner`, `Family`) and quick daily expense logging — persisted automatically in `localStorage`.
- **Idea Coach & Care**: Conversational Idea Coach (*How to Do It*, *Expected Outcomes*, *To Complete It* checklist), guided 4-4-4 calm breathing timer, and zero-waste playbooks.
- **PWA & Load Balancing**: Installable on Android/iOS home screen ([sw.js](file:///e:/Movies/help_homemaker/public/sw.js), [manifest.ts](file:///e:/Movies/help_homemaker/src/app/manifest.ts)), HTTP least-connections cluster (`npm run start:lb`), and multi-key AI round-robin load balancer (`GROQ_API_KEYS` / `GEMINI_API_KEYS`).

## Run Locally
```bash
npm install
npm run build
npm run start:lb   # Runs 2-worker HTTP load balancer on http://localhost:3000
```

## Deploy for Free on Vercel
1. Push this repository to GitHub (or run `npx vercel` from this folder).
2. Import the repo in [Vercel](https://vercel.com/new) (Framework Preset: **Next.js** — auto-detected).
3. Add **one** or **multiple comma-separated keys** in Vercel Project Settings → Environment Variables for multi-user load balancing:
   - `GROQ_API_KEY` or `GROQ_API_KEYS=gsk_key1,gsk_key2` (recommended: powers Whisper voice, Vision photo scanning, Chat, Meal Planner, and Idea Coach)
   - `GEMINI_API_KEY` or `GEMINI_API_KEYS`
   - `OPENAI_API_KEY` or `OPENAI_API_KEYS`
4. Even with **zero API keys**, the built-in Smart Local Assistant powers interactive cooking, kids lessons, routines, and grocery extraction out of the box, and users can also paste their own key inside the in-app **Settings** modal.
