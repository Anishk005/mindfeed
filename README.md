# MindFeed

### Less scrolling. More learning.

**MindFeed** is a curated short-video learning platform designed to make everyday scrolling more meaningful. It brings educational and knowledge-based short-form videos into a focused experience, allowing users to explore content based on their interests.

🌐 **Live Website:** [mindfeed-web.vercel.app](https://mindfeed-web.vercel.app/)

📱 **Android App:** Available as an APK.

---

## Overview

Short-form video platforms make content easy to consume, but discovering useful and educational content can often be difficult.

MindFeed explores a different approach: a curated learning feed where users can select their interests and discover relevant short videos without relying on an unrestricted creator-upload model.

The platform uses a shared backend to manage video content across its web and mobile experiences.

## Key Features

- **Interest-Based Discovery:** Select topics of interest to personalise the video feed.
- **Vertical Video Experience:** Browse short videos through a familiar, swipe-based interface.
- **Curated Content:** Videos are added and managed through an admin dashboard.
- **Category-Based Filtering:** Display videos relevant to the user's selected interests.
- **Saved Videos:** Save videos for later access.
- **Shared Backend:** Web and Android applications use the same Supabase database.
- **Admin Dashboard:** Manage video content and publishing status.
- **Responsive Web Experience:** Access MindFeed through a browser.
## Screenshots

### 1. MindFeed Landing Page

![MindFeed Landing Page](screenshots/mindfeed-landing.png)

### 2. Interest Selection

![MindFeed Interest Selection](screenshots/mindfeed-interests.png)

### 3. Admin Dashboard – Video Library

![MindFeed Admin Dashboard](screenshots/mindfeed-admin-dashboard.png)

## Product Experience

1. Visit MindFeed.
2. Explore the platform and its purpose.
3. Select your preferred interests.
4. Continue to your personalised learning feed.
5. Browse curated short videos.
6. Save videos you want to revisit.

## Technology Stack

| Component | Technologies |
|---|---|
| Mobile Application | React Native, Expo, TypeScript |
| Web Application | Next.js, React, TypeScript |
| Admin Dashboard | Next.js, React |
| Backend & Database | Supabase |
| Authentication | Supabase Auth |
| Video Playback | YouTube Embedded Player |
| Mobile Storage | AsyncStorage |
| Deployment | Vercel |
| Android Builds | Expo Application Services (EAS) |

## Project Architecture

The project is organised into three main applications sharing a common backend.

```text
MindFeed/
│
├── admin-dashboard/
│   └── Next.js admin application
│
├── web-app/
│   └── Next.js web application
│
├── assets/
│   └── Application assets
│
├── public/
│   └── Hosted video player pages
│
├── services/
│   └── Shared application services
│
├── App.tsx
├── app.json
├── eas.json
├── index.ts
├── package.json
└── README.md
```

### System Overview

```text
                 MindFeed
                     |
       ┌─────────────┼─────────────┐
       |             |             |
   Android App    Web App     Admin Dashboard
       |             |             |
       └─────────────┼─────────────┘
                     |
                  Supabase
              Database & Auth
                     |
              Curated Videos
```

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- Expo Go or an Android development environment
- A Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/Anishk005/mindfeed.git

cd mindfeed
```

### 2. Configure the mobile application

Create a `.env` file in the project root:

```env
EXPO_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Install dependencies and start Expo:

```bash
npm install
npx expo start
```

### 3. Run the web application

```bash
cd web-app

npm install
```

Create a `.env.local` file inside `web-app/`:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` or the port displayed in your terminal.

### 4. Run the admin dashboard

```bash
cd admin-dashboard

npm install
```

Create a `.env.local` file inside `admin-dashboard/`:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Start the dashboard:

```bash
npm run dev
```

Use the configured administrator account to access content-management functionality.

## Backend Configuration

MindFeed uses Supabase for shared application data.

The backend manages:

- Video information and publishing status.
- User authentication.
- User interests and preferences.
- Saved videos.

The applications use Supabase Row Level Security (RLS) to control access to data.

**Security note:** Use the publishable key in client-side configuration. Never expose the Supabase secret or service-role key in frontend code or public repositories.

## Future Scope

Potential improvements include:

- Enhanced content discovery and search.
- More personalised recommendations.
- Improved learning progress tracking.
- Expanded content categories.
- Additional analytics for understanding user engagement.

## Project Links

- **Live Website:** https://mindfeed-web.vercel.app/
- **GitHub Repository:** https://github.com/Anishk005/mindfeed

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

**MindFeed — Less scrolling. More learning.**