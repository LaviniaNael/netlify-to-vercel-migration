import { getEnv } from './src/config/env.js';
import { NetlifyAPI } from './src/api/netlify.js';

async function run() {
  const env = getEnv();
  const netlify = new NetlifyAPI(env.NETLIFY_ACCESS_TOKEN);
  const allSites = await netlify.getSites();
  for (const site of allSites) {
    if (site.name === 'brainy-bits' || site.name === 'm00dplaylist' || site.name === 'code2z-team-c') {
      console.log(site.name, '->', site.build_settings?.repo_url);
    }
  }
}

run().catch(console.error);
