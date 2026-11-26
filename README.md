# Xolvance Hub

One internal system for every Xolvance department. It replaces Trello (Design), ClickUp (Data), Jira (IT) and the Google Sheets used by Product and Account. It also gives Marketing, HR and CRM a system for the first time.

The approval engine sits at the centre. Every department can raise a request to another department, and each request follows an approval route built from the org chart.

## What's in this repo

| Path | What it is |
| --- | --- |
| `dist/xolvance-hub.html` | The built website. It is a single file: open it in a browser to try it. |
| `web/` | Source: data, core logic and approval engine, views for each department, AI chat, DMs and right-click menus. |
| `brand/` | Xolvance logos. `build.js` embeds them into the page. |
| `docs/` | The system proposal (v1) and system design (v2) decks, the first clickable prototype, and screen mockups. |

## Main features

- **Sign-in without Google.** HR creates logins during onboarding, and new accounts go through approval. Each person lands in their own department.
- **Approvals.** Routes run through the requester's HOD, then the receiving department, with conditions such as an amount over RM 2,000. Step labels change with the viewer: the requester sees "Your HOD", everyone else sees "Marketing HOD".
- **Requests inbox.** Tabs for Needs my action, Waiting approval, Active and Closed. You can search, filter by department, type or handler, sort, and page through results.
- **Design.** Unlimited workspaces with lists you can edit, and an In progress list for each member. Cards carry website links. Proofing happens inside the card, with box comments. When approving a request, you either drop it in To do or assign it to someone.
- **Dashboard.** Timeline (drag to move, drag the ends to resize, week, month or year view) and workload. What you see depends on your level: staff see their own work, HODs see their team, directors see their branch, and the boss sees everything.
- **Other departments.** Data, IT (sprints and backlog), Marketing, Product, HR, CRM, and Account (expenses, payment queue, AutoCount export).
- **Everywhere.** A floating AI assistant that only knows what the viewer is allowed to see, floating direct messages, and right-click menus.

Demo data is kept in the browser's `localStorage` under the key `xolvance-hub-demo`.

## Build and test

```bash
npm install
npm run build   # writes dist/xolvance-hub.html
npm test        # Playwright regression; set CHROME_PATH if Chrome is not in the default location
```
