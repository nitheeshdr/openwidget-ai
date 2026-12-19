# r/foss post

**Image:** out/reddit-foss-poster.png (1600x900, light theme, headline "Build your own widget.")

## Title
I built OpenWidget AI, an MIT-licensed Android app that turns a sentence into a home-screen widget

## Body
Hi r/foss,

I've been working on OpenWidget AI, an Android app where you describe a widget ("water tracker with a big plus button", "countdown to my birthday on June 3") and it builds one you can put on your home screen.

**How it works**
- A widget is a small JSON spec (validated with zod) that the app renders natively with Jetpack Compose, so widgets are not images or webviews.
- The AI only produces the spec. You can ask for changes ("bigger", "make it green") and preview it before adding it.
- There are 18 templates that work without AI and cost nothing to use: clocks, countdowns, a to-do list you can tick off, water tracker and more.
- There's also a chat tab for ideas, and every chat and build is saved in a History you can delete.

**Privacy**
- No account and no sign-up. Widgets and chats stay on your device.
- Anonymous usage stats and crash reports are optional and can be switched off in Settings. There's a "delete all my data" button.
- Prompts go to the backend, which forwards them to a hosted LLM. I'm not claiming it's fully offline.

**Stack**
- Mobile: Expo / React Native with stock Jetpack Compose components (Material 3 Expressive)
- Backend: Next.js on Vercel, MongoDB
- Shared widget schema in a `packages/shared` package
- You can bring your own API key, and you can self-host the backend

**Links**
- Source (MIT): https://github.com/nitheeshdr/openwidget-ai
- Privacy policy: https://widget.setups.works/privacy

It's a solo project, so I'd really like feedback on the widget spec format and on what the app should not do. Issues and PRs are welcome.

## Comment to post right after (optional)
Happy to answer questions about the spec format or the self-hosting setup. APKs are on the GitHub releases page.
