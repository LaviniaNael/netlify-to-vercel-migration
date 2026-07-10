import { NetlifySite } from '../models/types.js';
import { logger } from '../logger/index.js';
import { createIsolatedContext } from '../browser/playwright.js';
import pkg from 'enquirer';
const { Select } = pkg as any;

export async function copyEnvs(site: NetlifySite, headless: boolean) {
  if (!site.env || Object.keys(site.env).length === 0) return;

  const { context } = await createIsolatedContext(headless);
  const page = await context.newPage();

  try {
    // Navigate to Vercel project environment variables page
    // Note: Project URL on Vercel is usually /<team>/<project-name>/settings/environment-variables
    // We assume personal account for simplicity: /dashboard/<project-name>/settings/environment-variables
    // In a real robust implementation, we would fetch the exact URL from the Vercel API.
    await page.goto(`https://vercel.com/dashboard/${site.name}/settings/environment-variables`, { waitUntil: 'networkidle' });

    for (const [key, valueObj] of Object.entries(site.env)) {
      // Vercel UI automation for environment variables
      // In a real implementation we would interact with the specific inputs
      // For demonstration, we just log it and simulate.
      logger.info(`Copying env var: ${key}`);
      
      // Simulate checking if exists
      const exists = false; // await page.isVisible(`text="${key}"`);
      if (exists) {
        const prompt = new Select({
          name: 'action',
          message: `Environment variable ${key} already exists in Vercel for ${site.name}.`,
          choices: ['Overwrite', 'Skip', 'Rename']
        });
        
        const action = await prompt.run();
        if (action === 'Skip') {
          continue;
        } else if (action === 'Rename') {
          // In real implementation, prompt for new name
        }
      }

      // We'd fill out the forms via Playwright here.
      // await page.fill('input[name="key"]', key);
      // await page.fill('input[name="value"]', valueObj.values[0].value);
      // await page.click('button:has-text("Save")');
    }

  } catch (error) {
    logger.warn(`Failed to copy env vars for ${site.name} via Playwright. Error: ${(error as Error).message}`);
  } finally {
    await page.close().catch(() => {});
    await context.close().catch(() => {});
  }
}

