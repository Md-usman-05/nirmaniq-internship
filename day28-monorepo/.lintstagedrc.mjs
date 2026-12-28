import path from 'node:path';

const quoteFiles = (files) =>
  files
    .map((file) => `"${path.relative(process.cwd(), file).replaceAll('\\', '/')}"`)
    .join(' ');

export default {
  '{apps/*/src,packages/*/src}/**/*.{ts,tsx,js,jsx,mjs}': (files) => {
    const fileList = quoteFiles(files);
    const commands = [
      `npx eslint --fix --max-warnings=0 ${fileList}`,
      `npx prettier --write ${fileList}`,
    ];

    const normalized = files.map((file) => file.replaceAll('\\', '/'));
    const typesChanged = normalized.some((f) => f.includes('/packages/types/'));
    const apiChanged = normalized.some((f) => f.includes('/apps/api/'));
    const webChanged = normalized.some((f) => f.includes('/apps/web/'));

    if (typesChanged) {
      commands.push('npm run build -w @training/types');
    }
    if (typesChanged || apiChanged) {
      commands.push('npm run typecheck -w @training/api');
    }
    if (typesChanged || webChanged) {
      commands.push('npm run typecheck -w @training/web');
    }

    return commands;
  },
  '*.{json,md,css,yml,yaml}': ['prettier --write'],
};