import { createIsolatedContext } from '../browser/playwright.js';
import { NetlifySite } from '../models/types.js';
import { detectFramework } from './buildSettings.js';
import { logger } from '../logger/index.js';

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 5000;

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function importProject(site: NetlifySite, headless: boolean): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const { context } = await createIsolatedContext(headless);
    const page = await context.newPage();

    try {
      // Navigate to Vercel new project page
      await page.goto('https://vercel.com/new', { waitUntil: 'domcontentloaded', timeout: 45000 });

      // Wait for the page to be fully interactive (search input or repo cards)
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {
        logger.warn(`[${site.name}] networkidle timed out, continuing anyway...`);
      });

      let repoUrl = site.build_settings.repo_url;
      if (!repoUrl) {
        throw new Error(`No repo URL found for ${site.name}`);
      }

      // Resolve actual repo URL in case it was renamed (e.g. on GitHub)
      try {
        const response = await fetch(repoUrl);
        if (response.url) {
          repoUrl = response.url;
        }
      } catch (err) {
        logger.warn(`[${site.name}] Could not resolve final repo URL (might be private or inaccessible). Using original.`);
      }

      const repoParts = repoUrl.split('/');
      let extractedRepoName = repoParts[repoParts.length - 1];
      if (extractedRepoName.endsWith('.git')) {
        extractedRepoName = extractedRepoName.slice(0, -4);
      }

      // Try the extracted repo name, then fallback to the Netlify project name
      const searchNames = Array.from(new Set([extractedRepoName, site.name]));
      let foundImport = false;
      let usedName = '';

      const importBtnSelector = '[data-testid*="import-button"]';
      const importLink = page.locator(`${importBtnSelector}, a:has-text("Import"), button:has-text("Import")`).first();

      for (const name of searchNames) {
        logger.info(`[${site.name}] Searching for repository "${name}" (attempt ${attempt}/${MAX_RETRIES})...`);

        let searched = false;

        // Strategy 1: Look for visible search input
        const searchInput = page.locator('input[data-testid="import-flow-layout/search-input"]').first();
        try {
          await searchInput.scrollIntoViewIfNeeded({ timeout: 5000 });
          await searchInput.waitFor({ state: 'visible', timeout: 5000 });
          await searchInput.fill(''); // clear previous input
          await searchInput.fill(name);
          await searchInput.press('Enter');
          searched = true;
        } catch {
          logger.warn(`[${site.name}] Primary search input not visible, trying alternative selectors...`);
        }

        // Strategy 2: Fallback to any search-type input
        if (!searched) {
          const fallbackSearch = page.locator('input[type="search"], input[placeholder*="Search"]').first();
          try {
            await fallbackSearch.focus({ timeout: 5000 });
            await fallbackSearch.fill('', { force: true });
            await fallbackSearch.fill(name, { force: true });
            await fallbackSearch.press('Enter');
            searched = true;
          } catch {
            logger.warn(`[${site.name}] Fallback search input also failed.`);
          }
        }

        if (!searched) {
          logger.warn(`[${site.name}] Could not interact with search input. Looking for repo in the page directly...`);
        }

        // Give React time to filter the list
        await page.waitForTimeout(3000);

        try {
          await importLink.waitFor({ state: 'visible', timeout: 10000 });
          foundImport = true;
          usedName = name;
          break; // Found the import button, stop searching
        } catch {
          logger.warn(`[${site.name}] Import button not found for "${name}".`);
        }
      }

      if (!foundImport) {
        throw new Error(`Repository not found on Vercel after trying names: ${searchNames.join(', ')}. Please ensure the Vercel GitHub App has access to this repository.`);
      }

      await importLink.click();

      // Wait for configuration page to load
      await page.waitForURL(/\/new\/import/, { timeout: 15000 });

      // Detect and verify framework
      const framework = detectFramework(site);
      if (framework) {
        logger.info(`[${site.name}] Detected framework: ${framework}`);
      }

      // Fill Build Command if specified
      if (site.build_settings.cmd) {
        // Expand "Build and Output Settings" if collapsed
        const settingsToggle = page.locator('text="Build and Output Settings"');
        try {
          await settingsToggle.click({ timeout: 5000 });
          await page.waitForTimeout(500);
        } catch {
          // Already expanded or not present
        }
        // Override build command
        const buildInput = page.locator('input[name="buildCommand"], input[placeholder*="build"]').first();
        try {
          await buildInput.fill(site.build_settings.cmd, { force: true });
        } catch {
          logger.warn(`[${site.name}] Could not set build command override.`);
        }
      }

      // Fill Output Directory if specified
      if (site.build_settings.dir) {
        const outputInput = page.locator('input[name="outputDirectory"], input[placeholder*="output"]').first();
        try {
          await outputInput.fill(site.build_settings.dir, { force: true });
        } catch {
          logger.warn(`[${site.name}] Could not set output directory override.`);
        }
      }

      // Click Deploy
      const deployBtn = page.locator('button:has-text("Deploy")').first();
      await deployBtn.click({ timeout: 10000 });

      // Wait for deployment to finish (up to 2 minutes)
      await page.waitForSelector('text="Congratulations!"', { timeout: 120000 });

      const url = page.url();
      return url;

    } catch (error) {
      lastError = error as Error;
      logger.warn(`[${site.name}] Attempt ${attempt}/${MAX_RETRIES} failed: ${lastError.message}`);

      if (attempt < MAX_RETRIES) {
        logger.info(`[${site.name}] Retrying in ${RETRY_DELAY_MS / 1000}s...`);
        await delay(RETRY_DELAY_MS);
      }
    } finally {
      await page.close().catch(() => {});
      await context.close().catch(() => {});
    }
  }

  throw lastError || new Error(`Import failed for ${site.name} after ${MAX_RETRIES} attempts`);
}
