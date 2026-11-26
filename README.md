# Internal System

One internal system for every department. It replaces Trello, Jira, ClickUp and the Google Sheets used by Product and Account, and gives Marketing, HR and CRM a system for the first time.

The approval engine sits at the centre. Every department can raise a request to another department, and each request follows an approval route built from the org chart.

## Work styles: Trello, Jira or ClickUp

Every person picks how they want to work, for each department they can see. The **Work style** switcher in the sidebar has three options:

| Style | Pages | What you get |
| --- | --- | --- |
| Trello | Workspaces | Boards with lists and cards: covers, labels, checklists, website links and in-card proofing |
| Jira | Sprint board, Backlog, Sprints | Story points, sprints whose plans and scope changes go to the department director for approval, backlog planning with capacity |
| ClickUp | Spaces, Board, Triage table, Planning | Spaces per team, a status board per space, a triage table of incoming requests, and a planning list, Gantt and delivery schedule |

All three styles show the same tasks, so a card moved in one style shows up in the same place in the other two. The choice only changes your own view; teammates keep theirs. Until you choose, each department opens in its usual style: Design in Trello, IT in Jira, Data and Product in ClickUp, and the others in Trello.

Department-specific tools stay in place whichever style you pick, for example IT's Workflows, Tech queue and Summary, Marketing's Vendors and Campaign calendar, and Account's expense and payment pages. Product's Table and Account's Finance sheets replace the Google Sheets those teams used.

Directors and the boss switch department with the Department picker at the top of the sidebar.

## What's in this repo

| Path | What it is |
| --- | --- |
| `dist/internal-system.html` | The built website. It is a single file: open it in a browser, or publish it as an Artifact. |
| `web/` | Source: data, core logic and approval engine, views for each department, AI chat, DMs and right-click menus. |
| `docs/screens/` | Screenshots of the main screens. |

## Main features

- **Sign-in without Google.** HR creates logins during onboarding, and new accounts go through approval. Each person lands in their own department.
- **Approvals.** Routes run through the requester's HOD, then the receiving department, with conditions such as an amount over RM 2,000. Step labels change with the viewer: the requester sees "Your HOD", everyone else sees "Marketing HOD".
- **Requests inbox.** Tabs for Needs my action, Waiting approval, Active and Closed. You can search, filter by department, type or handler, sort, and page through results.
- **Design.** Unlimited workspaces with lists you can edit, and an In progress list for each member. Cards carry website links. Proofing happens inside the card, with box comments. When approving a request, you either drop it in To do or assign it to someone.
- **Dashboard.** Timeline (drag to move, drag the ends to resize, week, month or year view) and workload. What you see depends on your level: staff see their own work, HODs see their team, directors see their branch, and the boss sees everything.
- **Other departments.** Data, IT (sprints and backlog), Marketing, Product, HR, CRM, and Account (expenses, payment queue, AutoCount export).
- **Everywhere.** A floating AI assistant that only knows what the viewer is allowed to see, floating direct messages, and right-click menus.

All people, vendors and figures in the demo data are fictional. Demo data is kept in the browser's `localStorage` under the key `internal-system-demo`. The sample password for every demo account is `demo2026`.

## Running it as an Artifact

The built page needs no server. When it is published as a claude.ai Artifact, declare two runtime capabilities:

- `sample` lets the AI assistant answer with Claude. Without it, the assistant falls back to built-in answers from the demo data.
- `downloads` lets the Account pages save Excel files (expense template, AutoCount export).

## Build and test

```bash
npm install
npm run build   # writes dist/internal-system.html
npm test        # Playwright regression; set CHROME_PATH if Chrome is not in the default location
```
