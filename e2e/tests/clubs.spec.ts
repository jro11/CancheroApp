import { expect, test } from '@playwright/test';

test.describe('Public clubs directory', () => {
  test('@smoke AC-11-01: shows seeded clubs from the backend in Spanish and English', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        // /auth/session is implemented in T-101 and returns 404 until then.
        const isUnimplementedSession =
          msg.location().url.endsWith('/api/v1/auth/session') && msg.text().includes('404');
        if (!isUnimplementedSession) {
          consoleErrors.push(`${msg.text()} (${msg.location().url})`);
        }
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto('/clubes');

    await expect(page.getByRole('heading', { level: 1, name: 'Clubes disponibles' })).toBeVisible();

    const clubDemo = page.locator('main li', { has: page.getByRole('heading', { name: 'Club Demo' }) });
    const clubNorte = page.locator('main li', { has: page.getByRole('heading', { name: 'Club Norte' }) });

    await expect(clubDemo).toBeVisible();
    await expect(clubDemo).toContainText('Córdoba');
    await expect(clubDemo).toContainText('Pádel');
    await expect(clubDemo).toContainText('Fútbol 5');
    await expect(clubDemo).toContainText('24.000');

    await expect(clubNorte).toBeVisible();
    await expect(clubNorte).toContainText('Córdoba');
    await expect(clubNorte).toContainText('Pádel');
    await expect(clubNorte).toContainText('Tenis');
    await expect(clubNorte).toContainText('28.000');

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByRole('button', { name: /EN/ }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Available clubs' })).toBeVisible();
    await expect(clubDemo).toContainText('Padel');
    await expect(clubDemo).toContainText('5-a-side football');
    await expect(clubDemo).toContainText('View time slots');
    await expect(clubNorte).toContainText('Tennis');

    await page.getByRole('button', { name: /ES/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Clubes disponibles' })).toBeVisible();

    await clubDemo.getByRole('link', { name: 'Ver horarios' }).click();
    await expect(page).toHaveURL(/\/c\/club-demo$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Disponibilidad del club' }),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('@smoke renders /clubes even while /auth/session stays pending', async ({ page }) => {
    let releaseSession!: () => void;
    const sessionPending = new Promise<void>((resolve) => {
      releaseSession = resolve;
    });
    let sessionRequested = false;

    await page.route('**/api/v1/auth/session', async (route) => {
      sessionRequested = true;
      await sessionPending;
      await route.abort().catch(() => undefined);
    });

    try {
      await page.goto('/clubes');

      await expect(
        page.getByRole('heading', { level: 1, name: 'Clubes disponibles' }),
      ).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Club Demo' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Club Norte' })).toBeVisible();
      expect(sessionRequested).toBe(true);
    } finally {
      releaseSession();
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    }
  });
});
