import pLimit from 'p-limit';
import { NetlifySite } from '../models/types.js';
import { MigrateOptions } from '../cli.js';
import { logger } from '../logger/index.js';
import { importProject } from './importProject.js';
import { getReport, saveReport, getState, saveState } from '../utils/storage.js';
import { copyEnvs } from './envs.js';
import { processDomains } from './domains.js';
import { VercelAPI } from '../api/vercel.js';
import fs from 'fs-extra';
import path from 'path';
import { fetchAndConvertConfig } from './configConverter.js';

export async function performMigration(sites: NetlifySite[], options: MigrateOptions, env: any) {
  const concurrency = parseInt(options.concurrency || '2', 10);
  const limit = pLimit(concurrency);
  
  const report = await getReport();
  const state = await getState();

  let sitesToMigrate = sites;
  if (options.resume && state.completedProjects.length > 0) {
    sitesToMigrate = sites.filter(site => !state.completedProjects.includes(site.id));
    logger.info(`Resuming. Skipping ${sites.length - sitesToMigrate.length} already completed projects.`);
  }

  const vercel = env.VERCEL_ACCESS_TOKEN ? new VercelAPI(env.VERCEL_ACCESS_TOKEN) : null;
  const startTime = Date.now();

  const tasks = sitesToMigrate.map(site => limit(async () => {
    logger.info(`Starting migration for: ${site.name}`);
    try {
      if (options.dryRun) {
        logger.info(`[DRY-RUN] Would import ${site.name}`);
        if (site.env) {
           logger.info(`[DRY-RUN] Would copy ${Object.keys(site.env).length} env vars for ${site.name}`);
        }
        if (site.custom_domain) {
           logger.info(`[DRY-RUN] Would process domain ${site.custom_domain} for ${site.name}`);
        }
        return;
      }

      // 1. Playwright import
      const vercelProjectUrl = await importProject(site, !!options.headless);
      
      // 2. Fetch Vercel project ID (requires Vercel API if we want robust ID)
      // For simplicity, assume importProject handles the heavy lifting or we use the Vercel API
      // If we don't have project ID, we can't easily push envs via API without it, 
      // but Playwright could also do it. Let's assume we use Playwright for import, 
      // and maybe API for Envs if we have Vercel token.

      // 3. Environment Variables
      if (site.env) {
         await copyEnvs(site, !!options.headless);
         report.envVarCount[site.name] = Object.keys(site.env).length;
      }

      // 4. Domains
      if (site.custom_domain) {
         await processDomains(site, report);
      }

      // 5. Config conversion (SEO, Headers, Redirects)
      const configOutDir = path.resolve(process.cwd(), 'vercel-configs');
      await fs.ensureDir(configOutDir);
      const generated = await fetchAndConvertConfig(site, configOutDir);
      if (!report.configGenerated) report.configGenerated = [];
      if (generated) report.configGenerated.push(site.name);

      report.imported.push(site.name);
      report.deployUrls[site.name] = vercelProjectUrl || `https://vercel.com/project/${site.name}`;
      
      state.completedProjects.push(site.id);
      state.lastCompletedProjectId = site.id;
      await saveState(state);
      
      logger.success(`✔ Imported ${site.name}`);

    } catch (err: any) {
      logger.error(`Migration failed for ${site.name}: ${err.message}`);
      report.failed.push({ name: site.name, error: err.message });
    }
  }));

  await Promise.all(tasks);

  report.duration = `${((Date.now() - startTime) / 1000).toFixed(2)}s`;
  await saveReport(report);

  // Write markdown report
  const mdReportPath = path.resolve(process.cwd(), 'report.md');
  await generateMarkdownReport(report, mdReportPath);
  logger.info(`Saved migration report to report.json and report.md`);
}

async function generateMarkdownReport(report: any, dest: string) {
  const md = [
    `# Migration Report`,
    `**Duration:** ${report.duration}`,
    ``,
    `## Imported (${report.imported.length})`,
    report.imported.map((i: string) => `- ${i}`).join('\\n'),
    ``,
    `## Failed (${report.failed.length})`,
    report.failed.map((f: any) => `- ${f.name}: ${f.error}`).join('\\n'),
    ``,
    `## Deploy URLs`,
    Object.entries(report.deployUrls).map(([k, v]) => `- ${k}: ${v}`).join('\n'),
    ``,
    `## Domains`,
    `| Project | Domain | Action | Status |`,
    `|---------|--------|--------|--------|`,
    report.domains.map((d: any) => `| ${d.project} | ${d.domain} | ${d.action} | ${d.status} |`).join('\n'),
    ``,
    `## Vercel Configurations Generated`,
    `We parsed \`netlify.toml\`, \`_redirects\`, and \`_headers\` from the repositories and generated equivalent \`vercel.json\` files.`,
    `Check the \`vercel-configs/\` directory in your current folder. You will need to commit these files to your repositories to preserve SEO and optimizations.`,
    ...(report.configGenerated || []).map((c: string) => `- ${c}`)
  ].join('\n');
  await fs.writeFile(dest, md);
}
