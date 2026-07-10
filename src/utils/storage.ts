import fs from 'fs-extra';
import path from 'path';
import { MigrationState, MigrationReport } from '../models/types.js';

const STORAGE_DIR = path.resolve(process.cwd(), 'storage');
const STATE_FILE = path.join(STORAGE_DIR, 'state.json');
const REPORT_FILE = path.join(STORAGE_DIR, 'report.json');

export async function initStorage() {
  await fs.ensureDir(STORAGE_DIR);
}

export async function getState(): Promise<MigrationState> {
  if (await fs.pathExists(STATE_FILE)) {
    return fs.readJSON(STATE_FILE);
  }
  return { lastCompletedProjectId: null, completedProjects: [] };
}

export async function saveState(state: MigrationState) {
  await fs.writeJSON(STATE_FILE, state, { spaces: 2 });
}

export async function getReport(): Promise<MigrationReport> {
  if (await fs.pathExists(REPORT_FILE)) {
    return fs.readJSON(REPORT_FILE);
  }
  return {
    imported: [],
    skipped: [],
    failed: [],
    duration: '0s',
    deployUrls: {},
    domains: [],
    envVarCount: {},
  };
}

export async function saveReport(report: MigrationReport) {
  await fs.writeJSON(REPORT_FILE, report, { spaces: 2 });
}
