import { getEnv } from './config/env.js';
import { logger } from './logger/index.js';
import { initStorage, getState, getReport } from './utils/storage.js';
import { NetlifyAPI } from './api/netlify.js';
import { discoverProjects } from './migration/discover.js';
import { promptSelection } from './migration/prompt.js';
import { authenticatePlaywright } from './browser/auth.js';
import { performMigration } from './migration/index.js';

export interface MigrateOptions {
  dryRun?: boolean;
  resume?: boolean;
  only?: string[];
  exclude?: string[];
  concurrency?: string;
  headless?: boolean;
  verbose?: boolean;
}

export async function migrateCommand(options: MigrateOptions) {
  try {
    const env = getEnv();
    await initStorage();

    const netlify = new NetlifyAPI(env.NETLIFY_ACCESS_TOKEN);
    
    logger.info('Discovering Netlify projects...');
    const allSites = await netlify.getSites();
    
    const validSites = discoverProjects(allSites, options);
    if (validSites.length === 0) {
      logger.warn('No eligible Netlify projects found for migration.');
      return;
    }

    let selectedSites = validSites;
    if (!options.resume && (!options.only || options.only.length === 0)) {
      selectedSites = await promptSelection(validSites);
    }
    
    if (selectedSites.length === 0) {
      logger.info('No projects selected. Exiting.');
      return;
    }

    if (!options.dryRun) {
      logger.info('Ensuring Playwright authentication for Vercel/GitHub...');
      await authenticatePlaywright(!!options.headless);
    }

    logger.info(`Starting migration for ${selectedSites.length} project(s)...`);
    await performMigration(selectedSites, options, env);
    
    logger.success('Migration completed!');
  } catch (error) {
    logger.error('Migration failed unexpectedly.');
    logger.error(error as Error);
    process.exit(1);
  }
}
