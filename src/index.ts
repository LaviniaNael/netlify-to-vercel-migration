import { Command } from 'commander';
import { migrateCommand } from './cli.js';

const program = new Command();

program
  .name('netlify-to-vercel')
  .description('CLI to migrate Netlify projects to Vercel')
  .version('1.0.0');

program
  .command('migrate')
  .description('Migrate Netlify projects to Vercel')
  .option('--dry-run', 'Dry run, do not touch Vercel')
  .option('--resume', 'Resume from the last completed project')
  .option('--only <projects...>', 'Only migrate specific projects (by name)')
  .option('--exclude <projects...>', 'Exclude specific projects (by name)')
  .option('--concurrency <number>', 'Number of concurrent migrations', '2')
  .option('--headless', 'Run Playwright in headless mode', false)
  .option('--verbose', 'Verbose logging', false)
  .action(migrateCommand);

program.parse(process.argv);
