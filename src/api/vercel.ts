import axios from 'axios';
import { VercelProject } from '../models/types.js';

export class VercelAPI {
  private client;

  constructor(token: string) {
    this.client = axios.create({
      baseURL: 'https://api.vercel.com',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getProjects(): Promise<VercelProject[]> {
    let allProjects: VercelProject[] = [];
    let url = '/v9/projects';
    
    while (url) {
      const response = await this.client.get(url);
      allProjects = allProjects.concat(response.data.projects);
      
      const next = response.data.pagination?.next;
      if (next) {
        url = `/v9/projects?until=${next}`;
      } else {
        break;
      }
    }

    return allProjects;
  }
  
  async createEnv(projectId: string, envs: any[]) {
     for(const env of envs) {
         try {
             await this.client.post(`/v10/projects/${projectId}/env`, env);
         } catch(err) {
             // Ignore duplicate env error or handle appropriately
             // Will be handled in migration logic.
         }
     }
  }
}
