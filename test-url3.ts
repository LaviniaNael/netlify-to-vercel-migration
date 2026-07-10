import { getEnv } from './src/config/env.js';
import { NetlifyAPI } from './src/api/netlify.js';

async function run() {
  const env = getEnv();
  const netlify = new NetlifyAPI(env.NETLIFY_ACCESS_TOKEN);
  const allSites = await netlify.getSites();
  for (const site of allSites) {
    if (site.name === 'brainy-bits') {
      console.log(site.build_settings);
    }
  }
}

run().catch(console.error);
