import { test, expect, type Page } from '@playwright/test';

const viewports = [
  { name: '360x800', width: 360, height: 800 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1440x900', width: 1440, height: 900 },
];

async function createGroup(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create first trip' }).click();
  await page.getByLabel('Trip name').fill('Layout Test');
  await page.getByLabel('Person name 1').fill('Alice');
  await page.getByLabel('Person name 2').fill('Bob');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForURL(/\/group\//);
}

async function getTabBarTop(page: Page): Promise<number> {
  return page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('[data-testid^="tab-icon-"]'))
      .map((icon) => icon.closest('[role="tab"]'))
      .filter((tab): tab is Element => tab !== null);
    if (tabs.length === 0) return window.innerHeight;
    let el: HTMLElement | null = tabs[0] as HTMLElement;
    for (let i = 0; i < 8 && el; i++) {
      const r = el.getBoundingClientRect();
      if (
        r.height >= 40 &&
        r.height < 140 &&
        r.width > 200 &&
        r.bottom > window.innerHeight - 120
      ) {
        return r.top;
      }
      el = el.parentElement;
    }
    const tops = tabs.map((t) => (t as HTMLElement).getBoundingClientRect().top);
    return Math.min(...tops);
  });
}

for (const vp of viewports) {
  test.describe(`layout ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test(`first content visible at top and last content above tab bar on all screens (${vp.name})`, async ({
      page,
    }) => {
      await createGroup(page);

      const screens = [
        { tab: /Trips/i, title: 'Layout Test' },
        { tab: /New expense/i, title: 'New expense' },
        { tab: /Settle/i, title: 'Who owes whom' },
        { tab: /Summary/i, title: 'Trip summary' },
        { tab: /Settings/i, title: 'Settings' },
      ];

      for (const screen of screens) {
        await page.getByRole('tab', { name: screen.tab }).first().click();
        const start = page
          .getByTestId('screen-content-start')
          .filter({ hasText: screen.title })
          .first();
        await expect(start).toBeVisible({ timeout: 10000 });

        const startBox = await start.boundingBox();
        expect(startBox, `start box missing on ${screen.tab}`).toBeTruthy();
        expect(
          startBox!.y,
          `${screen.tab} @${vp.name}: content top ${startBox!.y} should be >= 0`,
        ).toBeGreaterThanOrEqual(0);

        // Scroll to end and check last element is above tab bar
        await page.evaluate(() => {
          const scrollers = Array.from(document.querySelectorAll('div, main, section')).filter(
            (el) => {
              const s = window.getComputedStyle(el);
              return (
                (s.overflowY === 'auto' || s.overflowY === 'scroll') &&
                el.scrollHeight > el.clientHeight + 10
              );
            },
          );
          for (const el of scrollers) el.scrollTop = el.scrollHeight;
          window.scrollTo(0, document.body.scrollHeight);
        });
        await page.waitForTimeout(100);

        const visibleEnd = page.locator('[data-testid="screen-content-end"]:visible').first();
        await expect(
          visibleEnd,
          `screen-content-end missing on ${screen.tab} @${vp.name}`,
        ).toBeAttached({ timeout: 5000 });
        await visibleEnd.scrollIntoViewIfNeeded({ timeout: 5000 });
        await page.waitForTimeout(100);

        const tabBarTop = await getTabBarTop(page);
        const endBox = await visibleEnd.boundingBox();
        expect(endBox, `end box missing on ${screen.tab}`).toBeTruthy();
        expect(
          endBox!.y + endBox!.height,
          `${screen.tab} @${vp.name}: content bottom ${endBox!.y + endBox!.height} should be <= tab bar top ${tabBarTop}`,
        ).toBeLessThanOrEqual(tabBarTop + 2);
      }
    });
  });
}
