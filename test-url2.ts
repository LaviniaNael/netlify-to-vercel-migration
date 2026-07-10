import { getEnv } from './src/config/env.js';
import { NetlifyAPI } from './src/api/netlify.js';

async function run() {
  const env = getEnv();
  const netlify = new NetlifyAPI(env.NETLIFY_ACCESS_TOKEN);
  const allSites = await netlify.getSites();
  for (const site of allSites) {
    if (site.build_settings?.repo_url?.endsWith('/')) {
      console.log('Trailing slash found!', site.name, site.build_settings.repo_url);
    }
  }
}

run().catch(console.error);
