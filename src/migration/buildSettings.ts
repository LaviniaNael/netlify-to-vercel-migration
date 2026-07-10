import { NetlifySite } from '../models/types.js';

export function detectFramework(site: NetlifySite): string {
  const { cmd, dir } = site.build_settings;
  const cmdLower = (cmd || '').toLowerCase();
  const dirLower = (dir || '').toLowerCase();

  if (cmdLower.includes('next build')) return 'Next.js';
  if (cmdLower.includes('vite build') || cmdLower.includes('tsc && vite build')) return 'Vite';
  if (cmdLower.includes('astro build')) return 'Astro';
  if (cmdLower.includes('remix build')) return 'Remix';
  if (cmdLower.includes('nuxt build') || cmdLower.includes('nuxt generate')) return 'Nuxt';
  if (cmdLower.includes('svelte-kit build') || cmdLower.includes('vite build') && dirLower === '.svelte-kit') return 'SvelteKit';
  if (cmdLower.includes('react-scripts build')) return 'React'; // Create React App
  
  if (cmdLower === '' && dirLower === '') return 'Static';
  
  return 'Unknown';
}
