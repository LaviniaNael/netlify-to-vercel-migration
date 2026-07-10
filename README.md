# Netlify to Vercel Migration Tool (Automated Bulk Transfer)

Looking for a fast, automated way to handle your **Netlify to Vercel migration**? You're in the right place!

##  Why I Built This (The Story)

In Egypt, Netlify is unfortunately blocked. Any Netlify link only opens if you're using a VPN, which meant all my hosted projects were practically inaccessible to regular users. I urgently needed to **migrate to Vercel**, but importing each repository manually through the Vercel dashboard was way too much work. 

That's why I created this tool: to make the process of **migrating from Netlify to Vercel** completely automated and effortless. If you are looking to bulk transfer your projects, export Netlify settings, and easily deploy everything to Vercel in one go—this tool is exactly what you need.

---

##  Key Features (Why Use This Netlify Migration Script?)

- **Automated Discovery**: Fetches all projects from your Netlify account automatically.
- **Bulk Vercel Import**: Connects to Vercel and handles repository imports automatically.
- **SEO & Performance Transfer**: Parses `netlify.toml`, `_redirects`, and `_headers` from your GitHub repos, then generates equivalent `vercel.json` configurations. Your SEO rules and redirects are kept safely intact!
- **Environment Variables Sync**: Copies all environment variables across platforms.
- **Renamed GitHub Repos Handled**: Automatically resolves HTTP redirects if your GitHub repo name has changed since you originally set it up on Netlify.
- **Resilience**: Supports resuming from interruptions (`--resume`) and parallel execution (`--concurrency`).
- **Reports**: Generates detailed `report.json` and `report.md` after completion so you know exactly what was migrated and which DNS records need updating.

---

##  How It Works

This Netlify migration tool operates in four main steps:
1. **Discovery**: Uses your Netlify Access Token to pull a list of all your sites.
2. **Browser Automation**: Since Vercel doesn't have an open API for mass importing repositories on free tiers, this script utilizes **Playwright** to mimic your browser. It securely logs into Vercel and automatically triggers the GitHub repository imports.
3. **Configuration Translation**: The tool fetches Netlify-specific rules (`netlify.toml`, `_redirects`, `_headers`) directly from your GitHub repositories and saves translated Vercel configurations (`vercel.json`) locally for you to commit.
4. **Deployment & Reporting**: Triggers deployments and outputs a detailed markdown report with your new Vercel links and required DNS updates.

---

##  Installation

Ensure you have Node.js 20+ and `npm` (or `pnpm`) installed.

```bash
git clone https://github.com/your-username/netlify-to-vercel.git
cd netlify-to-vercel
npm install
npm run build
```

##  Setup

1. Create your environment configuration file:
```bash
cp .env.example .env
```

2. Add your Netlify and Vercel credentials to `.env`:
   - **Netlify Token**: Generate at [Netlify > User Settings > Applications](https://app.netlify.com/user/applications).
   - **Vercel Token** (Optional, for API interactions): Generate at [Vercel > Account Settings > Tokens](https://vercel.com/account/tokens).

##  Usage

Start the migration CLI:

```bash
npm run start migrate
```

### Useful CLI Options

- `--dry-run`: Don't touch Vercel, just show what would happen.
- `--resume`: Resume from the last completed project (great if your internet cuts out).
- `--only <projects...>`: Only migrate specific projects by name.
- `--exclude <projects...>`: Exclude specific projects.
- `--concurrency <number>`: Number of concurrent migrations (default 2).
- `--headless`: Run Playwright in headless mode (invisible browser).
- `--verbose`: Enable detailed logging.

### Example Commands

```bash
# Dry run to see what the migration tool will do
npm run start migrate -- --dry-run

# Run migration headless with high concurrency
npm run start migrate -- --headless --concurrency 4

# Resume a failed migration bulk import
npm run start migrate -- --resume
```

---

##  Troubleshooting

- **Playwright Timeout/Authentication**: If Playwright times out during the Vercel import, run the command *without* `--headless` first. A browser window will open allowing you to manually log into Vercel and authenticate GitHub. The script will cache this authentication for future runs.
- **Repository Not Found**: Ensure your Vercel GitHub App has access to the repositories you are trying to import.

##  Contributing
Contributions, issues, and feature requests are welcome! If this script helped you successfully complete your Netlify migration, consider giving the repo a star. ⭐

##  License
MIT
