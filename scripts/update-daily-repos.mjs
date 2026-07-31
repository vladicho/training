import { readFile, writeFile } from 'node:fs/promises';

const catalog = await readFile(new URL('../REPOSITORIOS_100.md', import.meta.url), 'utf8');
const repositories = [...catalog.matchAll(/^\d+\. \[(.+?)\]\((https?:\/\/[^)]+)\)$/gm)]
  .map(([, name, url]) => ({ name, url }))
  .filter(({ url }) => url.includes('github.com/'));

const selected = repositories.sort(() => Math.random() - 0.5).slice(0, 3);

const getJson = async (url) => {
  const response = await fetch(url, { headers: { 'User-Agent': 'training-daily-repos' } });
  if (!response.ok) throw new Error(`${response.status} ao acessar ${url}`);
  return response.json();
};

const cleanReadme = (markdown) => markdown
  .replace(/^```[\s\S]*?```/gm, '')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/^#+\s*/gm, '')
  .replace(/[*_`>#]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 420);

const daily = await Promise.all(selected.map(async (repository) => {
  const match = repository.url.match(/github\.com\/([^/]+\/[^/#?]+)/);
  const fullName = match?.[1];
  try {
    const api = await getJson(`https://api.github.com/repos/${fullName}`);
    let readme = '';
    try {
      const readmeResponse = await fetch(`https://raw.githubusercontent.com/${fullName}/${api.default_branch}/README.md`);
      if (readmeResponse.ok) readme = cleanReadme(await readmeResponse.text());
    } catch {}
    return {
      name: api.full_name,
      url: api.html_url,
      language: api.language || 'Diversas',
      summary: api.description || 'Repositório aberto para estudar e construir projetos.',
      readme: readme || 'Consulte o README original para entender a proposta, a instalação e os exemplos do projeto.'
    };
  } catch {
    return {
      ...repository,
      language: 'Não informado',
      summary: 'Veja o repositório original para conhecer sua proposta.',
      readme: 'O README completo está disponível no GitHub.'
    };
  }
}));

await writeFile(new URL('../src/data/daily-repos.json', import.meta.url), `${JSON.stringify(daily, null, 2)}\n`);
console.log(`Atualizados ${daily.length} repositórios do dia.`);
