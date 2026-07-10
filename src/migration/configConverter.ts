import fs from 'fs-extra';
import path from 'path';
import toml from 'toml';
import { NetlifySite } from '../models/types.js';
import { logger } from '../logger/index.js';

interface VercelConfig {
  redirects?: any[];
  headers?: any[];
  rewrites?: any[];
}

export async function fetchAndConvertConfig(site: NetlifySite, destDir: string): Promise<boolean> {
  let repoUrl = site.build_settings?.repo_url;
  if (!repoUrl) return false;

  // Resolve actual repo URL
  try {
    const res = await fetch(repoUrl);
    if (res.url) repoUrl = res.url;
  } catch (err) {}

  const repoParts = repoUrl.split('/');
  let repoName = repoParts[repoParts.length - 1];
  if (repoName.endsWith('.git')) repoName = repoName.slice(0, -4);
  const repoOwner = repoParts[repoParts.length - 2];
  
  const branch = site.build_settings?.repo_branch || 'main';
  const baseUrl = `https://raw.githubusercontent.com/${repoOwner}/${repoName}/${branch}`;

  let vercelConfig: VercelConfig = {};
  let foundConfig = false;

  // 1. Try fetching _redirects
  try {
    const redirectsRes = await fetch(`${baseUrl}/_redirects`);
    if (redirectsRes.ok) {
      const text = await redirectsRes.text();
      const parsed = parseRedirects(text);
      if (parsed.redirects.length > 0) vercelConfig.redirects = parsed.redirects;
      if (parsed.rewrites.length > 0) vercelConfig.rewrites = parsed.rewrites;
      foundConfig = true;
    }
  } catch (err) {}

  // 2. Try fetching _headers
  try {
    const headersRes = await fetch(`${baseUrl}/_headers`);
    if (headersRes.ok) {
      const text = await headersRes.text();
      const headers = parseHeaders(text);
      if (headers.length > 0) {
        if (!vercelConfig.headers) vercelConfig.headers = [];
        vercelConfig.headers.push(...headers);
        foundConfig = true;
      }
    }
  } catch (err) {}

  // 3. Try fetching netlify.toml
  try {
    const tomlRes = await fetch(`${baseUrl}/netlify.toml`);
    if (tomlRes.ok) {
      const text = await tomlRes.text();
      const parsed = toml.parse(text);
      
      if (parsed.redirects) {
        if (!vercelConfig.redirects) vercelConfig.redirects = [];
        if (!vercelConfig.rewrites) vercelConfig.rewrites = [];
        
        for (const r of parsed.redirects) {
          const source = r.from || r.origin;
          const destination = r.to || r.destination;
          const status = r.status || 301;
          
          if (source && destination) {
            if (status === 200) {
              vercelConfig.rewrites.push({ source, destination });
            } else {
              vercelConfig.redirects.push({ 
                source, 
                destination, 
                permanent: status === 301 || status === 308 
              });
            }
          }
        }
      }
      
      if (parsed.headers) {
        if (!vercelConfig.headers) vercelConfig.headers = [];
        for (const h of parsed.headers) {
          if (h.for && h.values) {
            const headersList = Object.entries(h.values).map(([k, v]) => ({ key: k, value: String(v) }));
            vercelConfig.headers.push({
              source: h.for,
              headers: headersList
            });
          }
        }
      }
      
      foundConfig = true;
    }
  } catch (err) {
    logger.warn(`Failed to parse netlify.toml for ${site.name}: ${err}`);
  }

  if (foundConfig && (vercelConfig.redirects?.length || vercelConfig.rewrites?.length || vercelConfig.headers?.length)) {
    const destPath = path.join(destDir, `vercel-${site.name}.json`);
    await fs.writeJSON(destPath, vercelConfig, { spaces: 2 });
    logger.success(`Generated Vercel configuration for ${site.name} at ${destPath}`);
    return true;
  }

  return false;
}

function parseRedirects(content: string) {
  const lines = content.split('\n');
  const redirects = [];
  const rewrites = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
      const source = parts[0];
      const destination = parts[1];
      const statusStr = parts.length > 2 ? parts[2].replace('!', '') : '301';
      const status = parseInt(statusStr, 10);

      if (status === 200) {
        rewrites.push({ source, destination });
      } else {
        redirects.push({ source, destination, permanent: status === 301 || status === 308 });
      }
    }
  }

  return { redirects, rewrites };
}

function parseHeaders(content: string) {
  const lines = content.split('\n');
  const headers = [];
  let currentSource = null;
  let currentHeaders: any[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!line.startsWith(' ') && !line.startsWith('\t')) {
      if (currentSource && currentHeaders.length > 0) {
        headers.push({ source: currentSource, headers: currentHeaders });
      }
      currentSource = trimmed;
      currentHeaders = [];
    } else if (currentSource) {
      const colonIndex = trimmed.indexOf(':');
      if (colonIndex > 0) {
        const key = trimmed.slice(0, colonIndex).trim();
        const value = trimmed.slice(colonIndex + 1).trim();
        currentHeaders.push({ key, value });
      }
    }
  }

  if (currentSource && currentHeaders.length > 0) {
    headers.push({ source: currentSource, headers: currentHeaders });
  }

  return headers;
}
