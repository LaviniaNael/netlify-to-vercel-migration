import pkg from 'enquirer';
const { MultiSelect } = pkg as any;
import { NetlifySite } from '../models/types.js';

export async function promptSelection(sites: NetlifySite[]): Promise<NetlifySite[]> {
  const choices = [
    { name: '--- Select All ---', value: 'ALL' },
    ...sites.map(site => ({
      name: site.name,
      value: site,
    }))
  ];

  const prompt = new MultiSelect({
    name: 'selected',
    message: `Found ${sites.length} Netlify Sites. Select projects to migrate (Press <space> to select, <a> to select all):`,
    choices,
    limit: 15,
    result(names: string[]) {
      if (names.includes('--- Select All ---')) {
        return sites;
      }
      // Return the actual site objects
      return names.filter(name => name !== '--- Select All ---').map(name => sites.find(s => s.name === name)!);
    }
  });

  try {
    const selected = await prompt.run();
    return selected as unknown as NetlifySite[];
  } catch (err) {
    return [];
  }
}
