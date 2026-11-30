const fs = require('fs');
const axios = require('axios');

const readFile = (path) => {
  return JSON.parse(fs.readFileSync(path, 'utf8'));
};

const generateDependenciesList = async () => {
  const { dependencies, devDependencies } = readFile('package.json');

  const dependenciesMarkdownList = await createMarkdownList(dependencies);
  const devDependenciesMarkdownList = await createMarkdownList(devDependencies);

  const dependenciesSection = `# Dependencies
${dependenciesMarkdownList.toSorted((first, second) => first.localeCompare(second)).join('\n')}
`;

  const devDependenciesSection = `
# Development Dependencies
${devDependenciesMarkdownList.toSorted((first, second) => first.localeCompare(second)).join('\n')}
`;

  const markdownContent = dependenciesSection + devDependenciesSection;
  fs.writeFileSync('docs/DEPENDENCIES.md', markdownContent, 'utf8');
};

const createMarkdownList = async (dependencies) => {
  const markdownList = [];
  for (const [name, version] of Object.entries(dependencies)) {
    try {
      const response = await axios.get(`https://registry.npmjs.org/${name}`);
      const data = await response.data;
      const description = data.description || '';
      markdownList.push(`- [${name}](https://www.npmjs.com/package/${name}) ${description}`);
    } catch (error) {
      console.error(`Error fetching data for ${name}:`, error);
    }
  }
  return markdownList;
};

generateDependenciesList();
