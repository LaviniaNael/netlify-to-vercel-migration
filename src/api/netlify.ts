import axios from 'axios';
import { NetlifySite } from '../models/types.js';

export class NetlifyAPI {
  private client;

  constructor(token: string) {
    this.client = axios.create({
      baseURL: 'https://api.netlify.com/api/v1',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getSites(): Promise<NetlifySite[]> {
    let allSites: NetlifySite[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const response = await this.client.get('/sites', {
        params: { page, per_page: 100 },
      });
      const sites = response.data;
      if (sites.length === 0) {
        hasMore = false;
      } else {
        allSites = allSites.concat(sites);
        page++;
      }
    }

    return allSites;
  }
}
