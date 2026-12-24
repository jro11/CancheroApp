/** The list of clubs with the sample data, its filter, the change of language and the way to a club. */
export default async function clubs({ page, shot, expect, lang }) {
  const texts = {
    es: { heading: '¿Dónde jugás?', football: 'Fútbol 5', other: /^EN/, otherHeading: 'Where are you playing?' },
    en: { heading: 'Where are you playing?', football: '5-a-side football', other: /^ES/, otherHeading: '¿Dónde jugás?' },
  }[lang];
  const club = (name) => page.locator('main li', { has: page.getByRole('heading', { name }) });

  await page.goto('/clubes');
  await expect(page.getByRole('heading', { level: 1, name: texts.heading })).toBeVisible();
  await expect(club('Club Demo')).toBeVisible();
  await expect(club('Club Norte')).toBeVisible();
  await shot('list');

  await page.getByRole('button', { name: texts.football }).click();
  await expect(club('Club Norte')).toHaveCount(0);
  await expect(club('Club Demo')).toBeVisible();
  await shot('football');

  await page.getByRole('button', { name: texts.other }).click();
  await expect(page.getByRole('heading', { level: 1, name: texts.otherHeading })).toBeVisible();

  await club('Club Demo').getByRole('link').click();
  await expect(page).toHaveURL(/\/c\/club-demo/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}
