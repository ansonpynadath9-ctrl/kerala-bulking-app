# Project Overview: Kerala Bulking App
This is a hyper-local fitness and nutrition tracking web app designed to help people in Kerala, India, bulk up and track calories.

# Core Logic & Modes
1. Student Mode: Budget-friendly bulking. Prioritizes cheap, high-calorie local foods (e.g., Nendran Pazham, Mutta/Eggs, Kadala Curry, Kappa, Cherupayar).
2. Normal Mode: Standard macro tracking. Includes higher-budget items (e.g., Chicken breast, Beef fry, Whey protein, Mathi/Ayala).

# Tech Stack
- Framework: Next.js (App Router)
- Language: TypeScript
- Styling: Tailwind CSS and Shadcn UI components
- Backend/Database: Supabase (PostgreSQL)

# Coding Standards
- Write clean, functional React components using React hooks.
- Always use ES modules (`import`/`export`), never CommonJS.
- Use Tailwind utility classes for all styling.
- When generating Supabase database queries, use the official `@supabase/supabase-js` client.
- Always prioritize mobile-first responsive design, as most users in Kerala will access this via smartphones.
- Do not make assumptions about complex nutrition math; ask for clarification before writing TDEE/Macro logic.