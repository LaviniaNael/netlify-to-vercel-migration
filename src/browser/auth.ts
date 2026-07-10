import { getBrowser, saveAuth, closeBrowser } from './playwright.js';
import { logger } from '../logger/index.js';
import pkg from 'enquirer';
const { Confirm } = pkg as any;

export async function authenticatePlaywright(headless: boolean) {
  const { context } = await getBrowser(headless);
  const page = await context.newPage();

  try {
    // Use 'domcontentloaded' — login pages never reach 'networkidle'
    // because they continuously fire analytics, SSO probes, etc.
    await page.goto('https://vercel.com/dashboard', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    // Short pause so any redirects can settle
    await page.waitForTimeout(3000);
    
    // Check if we are redirected to login
    const currentUrl = page.url();
    const needsLogin = currentUrl.includes('/login') ||
                       currentUrl.includes('/signup') ||
                       currentUrl.includes('accounts.google.com') ||
                       currentUrl.includes('github.com/login');

    if (needsLogin) {
      // We must show the browser to the user
      if (headless) {
        logger.warn('Running in headless mode but auth is needed. Please run without --headless first.');
        await closeBrowser();
        process.exit(1);
      }

      logger.info('');
      logger.info('🔐 Authentication required.');
      logger.info('   A browser window has been opened for you.');
      logger.info('   Please log into Vercel (and GitHub if prompted).');
      logger.info('   Take your time — there is no timeout on this step.');
      logger.info('');

      const prompt = new Confirm({
        name: 'loggedIn',
        message: 'Have you finished logging in to Vercel in the browser?'
      });

      const isLogged = await prompt.run();
      if (!isLogged) {
        logger.error('Authentication aborted.');
        process.exit(1);
      }

      // Give the page a moment to finish any post-login redirect
      await page.waitForTimeout(2000);

      // Verify the login actually worked by navigating to the dashboard again
      await page.goto('https://vercel.com/dashboard', {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
      await page.waitForTimeout(3000);

      const postLoginUrl = page.url();
      if (postLoginUrl.includes('/login') || postLoginUrl.includes('/signup')) {
        logger.error('Login does not appear to have succeeded (still on login page).');
        logger.error(`Current URL: ${postLoginUrl}`);
        logger.error('Please try again.');
        process.exit(1);
      }

      // Save auth state with the context that now has the cookies
      await saveAuth(context);
      logger.success('Authentication state saved successfully.');
    } else {
      logger.success('Already authenticated.');
    }
  } catch (error) {
    logger.error('Authentication failed.');
    throw error;
  } finally {
    await page.close();
    await context.close();
    // Keep the browser process open so migrations can create new contexts
  }
}
