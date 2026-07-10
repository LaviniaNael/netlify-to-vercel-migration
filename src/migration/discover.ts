import { NetlifySite } from '../models/types.js';
import { MigrateOptions } from '../cli.js';
import { logger } from '../logger/index.js';

export function discoverProjects(sites: NetlifySite[], options: MigrateOptions): NetlifySite[] {
  let valid = sites.filter(site => {
    // Must have a git repository
    if (!site.build_settings || !site.build_settings.repo_url) {
      return false;
    }
    return true;
  });

  if (options.only && options.only.length > 0) {
    valid = valid.filter(site => options.only!.includes(site.name));
  }

  if (options.exclude && options.exclude.length > 0) {
    valid = valid.filter(site => !options.exclude!.includes(site.name));
  }

  logger.info(`Found ${sites.length} total Netlify sites, ${valid.length} valid for migration (has Git repo).`);
  
  return valid;
}
