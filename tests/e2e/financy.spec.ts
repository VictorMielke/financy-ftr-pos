import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const password = 'Senha123!';
const email = (prefix: string) => `${prefix}-${Date.now()}@example.com`;

async function register(page: Page, address: string, name = 'Conta Teste') {
  await page.goto('/');
  await page.getByRole('link', { name: 'Criar conta', exact: true }).click();
  await page.getByLabel('Nome completo').fill(name);
  await page.getByLabel('E-mail', { exact: true }).fill(address);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Cadastrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeAttached();
}
async function logout(page: Page) {
  await page.getByRole('link', { name: 'Meu perfil' }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('heading', { name: 'Fazer login' })).toBeVisible();
}
async function login(page: Page, address: string) {
  await page.getByLabel('E-mail', { exact: true }).fill(address);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Lembrar-me').check();
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeAttached();
}
async function createCategory(page: Page, title: string) {
  await page.getByRole('link', { name: 'Categorias', exact: true }).click();
  await page.getByRole('button', { name: 'Nova categoria', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Título', { exact: true }).fill(title);
  await dialog.getByLabel('Descrição', { exact: true }).fill('Restaurantes, delivery e refeições');
  await dialog.getByRole('button', { name: 'Ícone: Alimentação' }).click();
  await dialog.getByRole('button', { name: 'Cor: Azul' }).click();
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
}
async function api(request: APIRequestContext, query: string, variables: object = {}, token?: string) {
  const response = await request.post('http://127.0.0.1:4001/graphql', { data: { query, variables }, headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const result = await response.json();
  expect(result.errors).toBeUndefined();
  return result.data;
}
async function verifyAssets(page: Page) {
  await expect.poll(() => page.locator('img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  const geometries = await page.locator('img').evaluateAll(images => images.map(image => ({ src: image.getAttribute('src'), width: image.getBoundingClientRect().width, height: image.getBoundingClientRect().height, expectedWidth: Number(image.getAttribute('width')), expectedHeight: Number(image.getAttribute('height')) })));
  for (const geometry of geometries) {
    expect(geometry.src).toMatch(/^\/assets\/figma\//);
    // O layout do Chromium quantiza dimensões fracionárias em unidades de 1/64 px.
    expect(Math.abs(geometry.width - geometry.expectedWidth), geometry.src!).toBeLessThanOrEqual(1 / 64);
    expect(Math.abs(geometry.height - geometry.expectedHeight), geometry.src!).toBeLessThanOrEqual(1 / 64);
  }
}
async function verifyBox(page: Page, selector: string, expected: { x: number; y: number; width: number; height: number }) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box).not.toBeNull();
  for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(box![key] - expected[key]), `${selector} ${key}`).toBeLessThanOrEqual(1);
}

test('cadastro, CRUD completo, perfil, login e isolamento entre contas', async ({ page }) => {
  const address = email('fluxo');
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await register(page, address);
  await expect(page.getByText('Nenhuma transação ainda')).toBeVisible();
  await createCategory(page, 'Alimentação');
  await page.getByRole('button', { name: 'Editar categoria Alimentação' }).click();
  await page.getByRole('dialog').getByLabel('Título', { exact: true }).fill('Refeições');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Refeições', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Transações', exact: true }).click();
  await page.getByRole('button', { name: 'Nova transação', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Descrição', { exact: true }).fill('Almoço de teste');
  await dialog.getByLabel('Data', { exact: true }).fill('2026-12-04');
  await dialog.getByLabel('Valor', { exact: true }).fill('89,50');
  await dialog.getByLabel('Categoria', { exact: true }).selectOption({ label: 'Refeições' });
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('cell', { name: '- R$ 89,50', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Editar transação Almoço de teste' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Descrição', { exact: true }).fill('Almoço atualizado');
  await dialog.getByLabel('Valor', { exact: true }).fill('100,25');
  await dialog.getByRole('button', { name: 'Receita', exact: true }).click();
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('cell', { name: '+ R$ 100,25', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Almoço atualizado', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Meu perfil' }).click();
  await page.getByLabel('Nome completo').fill('Nome Atualizado');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByRole('heading', { name: 'Nome Atualizado' })).toBeVisible();
  await expect(page.getByLabel('E-mail', { exact: true })).toBeDisabled();
  await logout(page);
  await register(page, email('outra'), 'Outra Pessoa');
  await expect(page.getByText('Nenhuma transação ainda')).toBeVisible();
  await page.getByRole('link', { name: 'Categorias', exact: true }).click();
  await expect(page.getByText('Nenhuma categoria criada')).toBeVisible();
  await logout(page);
  await login(page, address);
  await expect(page.getByText('Almoço atualizado', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Categorias', exact: true }).click();
  page.on('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Excluir categoria Refeições' }).click();
  await expect(page.getByText('Nenhuma categoria criada')).toBeVisible();
  await page.getByRole('link', { name: 'Transações', exact: true }).click();
  await expect(page.getByText('Sem categoria', { exact: true }).last()).toBeVisible();
  await page.getByRole('button', { name: 'Excluir transação Almoço atualizado' }).click();
  await expect(page.getByText('Nenhuma transação ainda')).toBeVisible();
  expect(errors).toEqual([]);
});

test('valida erros, filtros, paginação, foco e sessão inválida', async ({ page, request }) => {
  const address = email('filtros');
  const { register: account } = await api(request, 'mutation($input:RegisterInput!){register(input:$input){token}}', { input: { name: 'Pessoa Filtros', email: address, password } });
  const { createCategory: category } = await api(request, 'mutation{createCategory(input:{title:"Mercado",icon:"shopping-cart",color:"orange"}){id}}', {}, account.token);
  for (let index = 0; index < 13; index++) {
    await api(request, 'mutation($input:TransactionInput!){createTransaction(input:$input){id}}', { input: { description: `Compra ${String(index).padStart(2, '0')}`, amount: 1000 + index, type: index === 0 ? 'INCOME' : 'EXPENSE', date: index < 3 ? '2026-11-01' : '2026-12-04', categoryId: category.id } }, account.token);
  }
  await page.goto('/');
  await page.getByLabel('E-mail', { exact: true }).fill(address);
  await page.getByLabel('Senha', { exact: true }).fill('incorreta');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha inválidos.');
  await login(page, address);
  await page.getByRole('link', { name: 'Transações', exact: true }).click();
  await expect(page.getByText('1 a 10 | 13 resultados')).toBeVisible();
  await page.getByRole('button', { name: 'Próxima página' }).click();
  await expect(page.getByText('11 a 13 | 13 resultados')).toBeVisible();
  await page.getByLabel('Tipo', { exact: true }).selectOption('INCOME');
  await expect(page.getByText('1 a 1 | 1 resultados')).toBeVisible();
  await page.getByLabel('Tipo', { exact: true }).selectOption('');
  await page.getByLabel('Período', { exact: true }).selectOption('2026-11');
  await expect(page.getByText('1 a 3 | 3 resultados')).toBeVisible();
  await page.getByLabel('Período', { exact: true }).selectOption('');
  await page.getByLabel('Buscar', { exact: true }).fill('Compra 12');
  await expect(page.getByText('1 a 1 | 1 resultados')).toBeVisible();
  await page.getByLabel('Buscar', { exact: true }).fill('inexistente');
  await expect(page.getByText('Nenhuma transação encontrada')).toBeVisible();
  await page.getByRole('button', { name: 'Nova transação', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('Descrição', { exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Nova transação', exact: true })).toBeFocused();
  await page.getByLabel('Buscar', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Nova transação', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Descrição', { exact: true }).fill('Valor em milhares');
  await dialog.getByLabel('Data', { exact: true }).fill('2026-12-04');
  await dialog.getByLabel('Valor', { exact: true }).fill('0,00');
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('maior que zero');
  await dialog.getByLabel('Valor', { exact: true }).fill('1.000');
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByLabel('Buscar', { exact: true }).fill('Valor em milhares');
  await expect(page.getByRole('cell', { name: '- R$ 1.000,00', exact: true })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('financy.session', 'expired'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Fazer login' })).toBeVisible();
});

test('layout desktop e celular, seis páginas, diálogos e assets íntegros', async ({ page, request }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await verifyAssets(page);
  await verifyBox(page, '.auth-card', { x: 416, y: 112, width: 448, height: 582 });
  await page.screenshot({ path: testInfo.outputPath('login-desktop.png'), fullPage: true });
  await page.getByRole('link', { name: 'Criar conta', exact: true }).click();
  await verifyAssets(page);
  await verifyBox(page, '.auth-card', { x: 416, y: 112, width: 448, height: 662 });
  await page.screenshot({ path: testInfo.outputPath('cadastro-desktop.png'), fullPage: true });
  const address = email('visual');
  const { register: account } = await api(request, 'mutation($input:RegisterInput!){register(input:$input){token}}', { input: { name: 'Conta teste', email: address, password } });
  const examples = [
    ['Alimentação', 'Restaurantes, delivery e refeições', 'utensils', 'blue'],
    ['Entretenimento', 'Cinema, jogos e lazer', 'ticket', 'pink'],
    ['Investimento', 'Aplicações e retornos financeiros', 'piggy-bank', 'green'],
    ['Mercado', 'Compras de supermercado e mantimentos', 'shopping-cart', 'orange'],
    ['Salário', 'Renda mensal e bonificações', 'briefcase-business', 'green'],
    ['Saúde', 'Medicamentos, consultas e exames', 'heart-pulse', 'red'],
    ['Transporte', 'Gasolina, transporte público e viagens', 'car-front', 'purple'],
    ['Utilidades', 'Energia, água, internet e telefone', 'tool-case', 'yellow'],
  ];
  const ids: Record<string, string> = {};
  for (const [title, description, icon, color] of examples) {
    const { createCategory } = await api(request, 'mutation($input:CategoryInput!){createCategory(input:$input){id}}', { input: { title, description, icon, color } }, account.token);
    ids[title] = createCategory.id;
  }
  for (const [description, amount, date, type, category] of [
    ['Pagamento de Salário', 425000, '2026-12-01', 'INCOME', 'Salário'],
    ['Jantar no Restaurante', 8950, '2026-11-30', 'EXPENSE', 'Alimentação'],
    ['Posto de Gasolina', 10000, '2026-11-29', 'EXPENSE', 'Transporte'],
    ['Compras no Mercado', 15680, '2026-11-28', 'EXPENSE', 'Mercado'],
    ['Retorno de Investimento', 34025, '2026-11-26', 'INCOME', 'Investimento'],
    ['Aluguel', 170000, '2026-11-26', 'EXPENSE', 'Utilidades'],
    ['Freelance', 250000, '2026-11-24', 'INCOME', 'Salário'],
    ['Compras Jantar', 15000, '2026-11-22', 'EXPENSE', 'Mercado'],
    ['Cinema', 8800, '2026-11-18', 'EXPENSE', 'Entretenimento'],
  ]) await api(request, 'mutation($input:TransactionInput!){createTransaction(input:$input){id}}', { input: { description, amount, date, type, categoryId: ids[String(category)] } }, account.token);
  await page.goto('/');
  await login(page, address);
  await expect(page.getByText('Pagamento de Salário', { exact: true })).toBeVisible();
  await verifyAssets(page);
  await verifyBox(page, '.balance-card', { x: 48, y: 117, width: 378.6667, height: 118 });
  await verifyBox(page, '.recent-panel', { x: 48, y: 259, width: 781.3333, height: 523 });
  await page.screenshot({ path: testInfo.outputPath('dashboard-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Nova transação', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await verifyAssets(page);
  await page.screenshot({ path: testInfo.outputPath('transacao-dialog-desktop.png') });
  await page.keyboard.press('Escape');
  for (const [path, title] of [['/transacoes', 'Transações'], ['/categorias', 'Categorias'], ['/perfil', 'Conta teste']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    if (path === '/transacoes') await expect(page.getByText('Jantar no Restaurante', { exact: true })).toBeVisible();
    if (path === '/categorias') await expect(page.getByRole('heading', { name: 'Alimentação', exact: true })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${path.slice(1)}-desktop.png`), fullPage: true });
    await verifyAssets(page);
    if (path === '/categorias') await verifyBox(page, '.category-card', { x: 48, y: 345, width: 284, height: 226 });
    if (path === '/transacoes') await verifyBox(page, '.filters', { x: 48, y: 207, width: 1184, height: 122 });
    if (path === '/perfil') await verifyBox(page, '.profile-card', { x: 416, y: 117, width: 448, height: 609 });
  }
  await page.goto('/categorias');
  await page.getByRole('button', { name: 'Nova categoria', exact: true }).click();
  await verifyAssets(page);
  await page.screenshot({ path: testInfo.outputPath('categoria-dialog-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('categoria-dialog-mobile.png') });
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  for (const path of ['/', '/transacoes', '/categorias', '/perfil']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'Meu perfil' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${path.slice(1) || 'dashboard'}-mobile.png`), fullPage: true });
  }
});
