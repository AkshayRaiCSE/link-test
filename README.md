# Link Test

Paste a link and check where it actually connects to, and what it reveals about you, before you open it.

**Live demo:** https://link-test-9ras.onrender.com
(Free hosting sleeps when idle, so the first load can be slow.)

## The problem

Ads and shared links often bounce through other sites before reaching the page, and carry hidden details about where you clicked from, Which you usually find out after opening them.

## How it works

1. The server and not the browser, follows the redirects one step at a time, reading only the reply headers.
2. Every stop is checked: https, the "@" trick, number addresses, look-alike brand names, risky endings, downloads, bait words, hidden links and trackers.
3. You get a verdict: **No warnings found**, **Be careful** or **Avoid this link**.
4. **Link X-ray** cuts the link into labelled pieces and boxes the real site name.
5. **Privacy receipt** lists what each site would typically receive if you opened the link yourself.
6. If there is an OTP link, some links gets used up on visit, therefore as a caution layer, it displays a precaution and an option to check anyway.

The target site still receives a request, but from the server, without your IP address or cookies.

**Safety:** private and local addresses are blocked at every step, so the checker cannot be used to reach its own network (SSRF).

## Screenshots

![Screenshot 1](screenshot1.png)

![Screenshot 2](screenshot2.png)

![Screenshot 3](screenshot3.png)

## Tech stack

Node.js (no external packages), HTML, CSS, JavaScript, GitHub Actions, Render.

## Run it

Needs Node.js 20 or newer.

    git clone https://github.com/AkshayRaiCSE/link-test
    cd link-test
    npm start

Open http://localhost:3000

## Tests

    npm test

GitHub Actions runs them on every push. They check that:

- trackers are removed but useful parameters stay, so clean links do not break
- private addresses are refused, which protects the server
- a redirect loop stops, so one link cannot keep the server busy forever
- a move to another site raises a warning, which is the main thing users need to know
- bait download links are flagged
- a fake brand site is caught while the real one is not flagged
- the X-ray finds the real site behind a disguised name

## Limits

- "No warnings found" does not mean a link is safe.
- Redirects done by JavaScript inside a page are not followed.
- The lists of trackers, brands, bait words and site endings are short, so some scams pass and some harmless links are flagged.
- It does not read the page, check the site's age or use a scam blocklist.
- The privacy receipt shows what a site typically receives, not what it actually stores.
- There is no limit on how often someone can call the checker.
- Links are sent to the server to be checked, so don't paste private links, such as password resets or secret share links.

## AI use

Built with help from Claude.
