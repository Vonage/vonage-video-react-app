const fs = require('fs');
const path = require('path');

const outputPath = 'docs/DEPENDENCIES.md';

const readJson = (filePath) => {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
};

const generateDependenciesList = () => {
  const { dependencies, devDependencies } = readJson('package.json');
  const markdownContent = `# Dependencies
${createMarkdownList(dependencies).join('\n')}

# Development Dependencies
${createMarkdownList(devDependencies).join('\n')}
`;

  const isCheckMode = process.argv.includes('--check');

  if (!isCheckMode) {
    fs.writeFileSync(outputPath, markdownContent, 'utf8');
    return;
  }

  const committedContent = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : '';

  if (committedContent === markdownContent) return;

  console.error(`\n❌ ${outputPath} does not match package.json\n`);
  console.error(
    'Run `pnpm install`, then `pnpm dependencies:update`, and commit docs/DEPENDENCIES.md.\n'
  );
  process.exit(1);
};

const createMarkdownList = (dependencies) => {
  return Object.keys(dependencies)
    .toSorted((first, second) => first.localeCompare(second, 'en'))
    .map(function toMarkdownLine(name) {
      const description = readInstalledDescription(name);
      const link = `- [${name}](https://www.npmjs.com/package/${name})`;
      return description ? `${link} ${description}` : link;
    });
};

function readInstalledDescription(name) {
  const manifestPath = path.join('node_modules', name, 'package.json');

  if (!fs.existsSync(manifestPath)) {
    console.error(`\n❌ ${name} is not installed. Run \`pnpm install\` first.\n`);
    process.exit(1);
  }

  return (readJson(manifestPath).description ?? '').replace(/\s+/g, ' ').trim();
}

generateDependenciesList();
