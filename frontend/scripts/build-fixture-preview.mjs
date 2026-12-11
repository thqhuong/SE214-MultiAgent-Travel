import { copyFile, mkdir } from 'node:fs/promises';
import { build } from 'vite';

process.env.VITE_DEFAULT_DATA_SOURCE = 'mock';
process.env.VITE_USE_MOCK = 'true';
process.env.VITE_API_BASE_URL = '';

await build({ mode: 'fixture-preview', build: { outDir: 'dist-preview' } });

// A directory index lets static servers such as Python http.server open the planner directly.
await mkdir('dist-preview/planner', { recursive: true });
await copyFile('dist-preview/index.html', 'dist-preview/planner/index.html');
