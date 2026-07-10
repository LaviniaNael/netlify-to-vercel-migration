export interface NetlifyEnvVar {
  key: string;
  scopes: ('builds' | 'functions' | 'runtime' | 'post_processing')[];
  values: {
    id: string;
    value: string;
    context: 'all' | 'dev' | 'branch-deploy' | 'deploy-preview' | 'production' | 'branch';
    context_parameter?: string;
  }[];
}

export interface NetlifySite {
  id: string;
  name: string;
  url: string;
  custom_domain: string | null;
  build_settings: {
    cmd: string;
    dir: string;
    base: string;
    functions_dir?: string;
    repo_url?: string;
    repo_branch?: string;
  };
  env?: Record<string, NetlifyEnvVar>;
  plugins?: any[];
}

export interface VercelProject {
  id: string;
  name: string;
  framework?: string | null;
  nodeVersion?: string;
  accountId: string;
  updatedAt: number;
  createdAt: number;
}

export interface MigrationState {
  lastCompletedProjectId: string | null;
  completedProjects: string[];
}

export interface MigrationReport {
  imported: string[];
  skipped: string[];
  failed: { name: string; error: string }[];
  duration: string;
  deployUrls: Record<string, string>;
  domains: { project: string; domain: string; action: string; status: string }[];
  envVarCount: Record<string, number>;
  configGenerated?: string[];
}
