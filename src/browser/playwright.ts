import { chromium, Browser, BrowserContext } from 'playwright';
import path from 'path';
import fs from 'fs-extra';

let browser: Browser | null = null;

const AUTH_FILE = path.resolve(process.cwd(), 'playwright', 'auth.json');

let initPromise: Promise<Browser> | null = null;

/**
 * Get or launch the shared browser instance.
 * Each caller gets its own isolated BrowserContext so that
 * a crash in one task does not tear down others.
 */
async function ensureBrowser(headless = true): Promise<Browser> {
  if (browser && browser.isConnected()) {
    return browser;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    await fs.ensureDir(path.dirname(AUTH_FILE));

    browser = await chromium.launch({ headless });
    return browser;
  })();

  return initPromise;
}

/**
 * Create a fresh, isolated BrowserContext for a single migration task.
 * Each task gets its own context so failures are isolated.
 */
export async function createIsolatedContext(headless = true): Promise<{ browser: Browser, context: BrowserContext }> {
  const b = await ensureBrowser(headless);
  const hasAuth = await fs.pathExists(AUTH_FILE);

  const context = await b.newContext({
    storageState: hasAuth ? AUTH_FILE : undefined,
  });

  return { browser: b, context };
}

/**
 * Get the shared browser + a shared context (used only for auth flow).
 */
export async function getBrowser(headless = true): Promise<{ browser: Browser, context: BrowserContext }> {
  const b = await ensureBrowser(headless);
  const hasAuth = await fs.pathExists(AUTH_FILE);

  const context = await b.newContext({
    storageState: hasAuth ? AUTH_FILE : undefined,
  });

  return { browser: b, context };
}

export async function saveAuth(context: BrowserContext) {
  if (context) {
    await context.storageState({ path: AUTH_FILE });
  }
}

export async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
    initPromise = null;
  }
}
