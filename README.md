# 🚀 AI/ML Mastery Journey

> Your personal command center for learning, practicing, building, and mastering AI/ML.

**Learn → Practice → Build → Master**

## 🌟 Overview

AI/ML Mastery Journey is a personal learning dashboard that brings study tracking, technical notes, a customizable knowledge library, an AI/ML roadmap, project management, analytics, goals, resources, and revision planning into one workspace.

It helps learners maintain a structured record of what they study, what they build, and which concepts need more practice—rather than spreading progress across disconnected notes and checklists.

## ✨ Key Features

### 📊 Overview Dashboard
- Review learning activity, study time, consistency, and progress indicators.
- Visualize learning trends from your saved study records.
- Start with a clean workspace where metrics grow from your own activity.

### 📝 Add Learning & My Learning
- Record topics, subjects, dates, and study duration.
- Save concepts, Markdown notes, exercises, code snippets, and formulas.
- Track difficulty, understanding level, completion status, observations, and next topics.
- Attach resource links and supporting files.
- Search, browse, revisit, and update saved learning records.

### 🧠 Knowledge Library
- Organize topics with custom categories and subcategories.
- Build a structured knowledge base around your learning interests.
- Optionally import starter AI/ML knowledge domains.

### 🗺️ AI/ML Roadmap
- Organize learning into progressive stages and topics.
- Track status: Not Started, Learning, Practiced, Completed, or Needs Revision.
- Update topic mastery explicitly; a single study session does not automatically mark a topic complete.
- Optionally import a starter AI/ML roadmap.

### 💻 Projects
- Maintain a portfolio of technical and research projects.
- Record descriptions, technologies, algorithms, datasets, and project links.
- Track project status and progress.

### 📈 Analytics
- Explore study hours, learning activity, category distribution, and consistency.
- Review progress through charts and visual summaries.
- Export supported reports in CSV and print-friendly PDF formats.

### 🎯 Goals & Milestones
- Set daily, weekly, monthly, and yearly learning targets.
- Track progress and learning streaks.
- Record project, research, and career milestones.

### 🔖 Resources & Revision
- Organize documentation, research papers, courses, videos, books, articles, and GitHub resources.
- Schedule revision sessions and track scheduled, completed, and overdue reviews.

### 🤖 AI Mentor
An optional AI study assistant available through a collapsible drawer. With the Gemini service configured, it can support:
- Study-note summaries and concept explanations.
- Quiz generation and active-recall revision questions.
- Knowledge-gap analysis and next-topic recommendations.
- Weekly learning summaries and personalized study plans.

The AI Mentor uses a server-side Gemini integration. Configure the API key to enable live responses; the application reports when the service is unavailable rather than simulating AI output.

## 🧰 Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| Firebase Integration | Firebase |
| AI Integration | Google Gemini API, @google/genai |
| Charts | Recharts |
| Icons | Lucide React |
| Animation | Motion |
| Package Manager / Lockfile | Bun |

## 🏗️ Application Architecture

```text
AI/ML Mastery Journey
│
├── React + TypeScript Frontend
│   ├── Overview Dashboard
│   ├── Add Learning / My Learning
│   ├── Knowledge Library
│   ├── AI/ML Roadmap
│   ├── Projects
│   ├── Analytics
│   ├── Goals & Milestones
│   ├── Resources & Revision
│   └── Settings
│
├── Express + TypeScript Server
│   └── AI Mentor API
│
└── Integrations
    ├── Firebase
    └── Google Gemini API (optional)
```

## ⚙️ Getting Started

### Prerequisites
- Node.js
- npm or Bun
- Firebase project/configuration for the Firebase features used by the app
- Gemini API key (optional; required for live AI Mentor responses)

### 1. Clone the repository
```bash
git clone https://github.com/Pavanateja2007-aiml/personal-learning-dashboard.git
cd personal-learning-dashboard
```

### 2. Install dependencies
```bash
npm install
```

Or use Bun:
```bash
bun install
```

### 3. Configure environment variables
Create a .env file in the project root, using .env.example as a reference:
```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=your_application_url
```
- GEMINI_API_KEY enables server-side Gemini features.
- APP_URL should be set to the deployed application URL when required by your hosting/authentication configuration.

Never commit real API keys or private credentials.

### 4. Start the development server
```bash
npm run dev
```
The development server is configured to run at http://localhost:3000.

### 5. Build for production
```bash
npm run build
```

## 🔐 Security Notes
- Keep Gemini API credentials in server-side environment variables.
- Never commit API keys, passwords, or private configuration values.
- Apply appropriate Firebase authentication and database security rules.
- Validate user input and uploaded content.
- Restrict access to personal learning data to its authenticated owner.

## 🎨 Design Philosophy
- Minimal dark AI-engineering workspace aesthetic.
- Graphite surfaces with restrained neon-green accents.
- Clear typography and readable technical content.
- Focused navigation, responsive layouts, and uncluttered analytics.

## 🧭 Learning Workflow
1. **Learn** — Record concepts, notes, formulas, and resources.
2. **Practice** — Add exercises and code implementations.
3. **Build** — Connect learning to projects and research.
4. **Revise** — Schedule reviews and strengthen weak areas.
5. **Master** — Track progress through explicit roadmap milestones.

## 🚧 Project Status
This is an evolving personal learning dashboard. Features and integrations may change as development progresses. Refer to the source code and configuration files for current implementation details.

## 🔗 Repository
[Personal Learning Dashboard on GitHub](https://github.com/Pavanateja2007-aiml/personal-learning-dashboard)

---

<p align="center">Built to make learning measurable, structured, and continuous. 🚀</p>