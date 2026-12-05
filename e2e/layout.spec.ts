import { test, expect, type Page } from '@playwright/test';

const viewports = [
  { name: '360x800', width: 360, height: 800 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
];

async function createGroup(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create a group' }).click();
  await page.getByLabel('Group name').fill('Layout Test');
  await page.getByLabel('Member name 1').fill('Alice');
  await page.getByLabel('Member name 2').fill('Bob');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForURL(/\/group\//);
}

async function getHeaderBottom(page: Page): Promise<number> {
  // React Navigation header on web renders as a header/banner-like element at top.
  return page.evaluate(() => {
    // Try common RN-web / react-navigation header selectors
    const candidates = Array.from(document.querySelectorAll('header, [role="banner"]'));
    let bottom = 0;
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (r.width > 100 && r.height > 20 && r.height < 200 && r.top < 100) {
        bottom = Math.max(bottom, r.bottom);
      }
    }
    // fallback: look for the navigation header by style (RN web renders View with flexDirection row at top)
    if (bottom === 0) {
      const all = Array.from(document.querySelectorAll('div'));
      for (const el of all) {
        const r = el.getBoundingClientRect();
        if (r.top >= 0 && r.top < 40 && r.height >= 40 && r.height < 120 && r.width > 200) {
          // likely header
          const text = (el.textContent || '').trim();
          if (text.length < 60) bottom = Math.max(bottom, r.bottom);
        }
      }
    }
    return bottom;
  });
}

async function getTabBarTop(page: Page): Promise<number> {
  return page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    if (tabs.length === 0) return window.innerHeight;
    // Find the tab bar container by walking up from a tab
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
    // fallback: topmost tab element
    const tops = tabs.map((t) => (t as HTMLElement).getBoundingClientRect().top);
    return Math.min(...tops);
  });
}

for (const vp of viewports) {
  test.describe(`layout ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test(`first content below header and last content above tab bar on all screens (${vp.name})`, async ({
      page,
    }) => {
      await createGroup(page);

      const screens = [
        { tab: /Group/i, title: 'Layout Test' },
        { tab: /Add/i, title: 'New expense' },
        { tab: /Settle/i, title: 'Settle up' },
        { tab: /Reports/i, title: 'Reports' },
        { tab: /Settings/i, title: 'Settings' },
      ];

      for (const screen of screens) {
        await page.getByRole('tab', { name: screen.tab }).first().click();
        const start = page
          .getByTestId('screen-content-start')
          .filter({ hasText: screen.title })
          .first();
        await expect(start).toBeVisible({ timeout: 10000 });

        const headerBottom = await getHeaderBottom(page);
        expect(headerBottom, `header not found on ${screen.tab} @${vp.name}`).toBeGreaterThan(20);
        const startBox = await start.boundingBox();
        expect(startBox, `start box missing on ${screen.tab}`).toBeTruthy();
        // first content element top must be >= header bottom (with 2px tolerance)
        expect(
          startBox!.y,
          `${screen.tab} @${vp.name}: content top ${startBox!.y} should be >= header bottom ${headerBottom}`,
        ).toBeGreaterThanOrEqual(headerBottom - 2);

        // Scroll to end and check last element is above tab bar
        await page.evaluate(() => {
          // scroll the main scroll container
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
          `screen-content-end ausente em ${screen.tab} @${vp.name}`,
        ).toBeAttached({ timeout: 5000 });
        await visibleEnd.scrollIntoViewIfNeeded({ timeout: 5000 });
        await page.waitForTimeout(100);

        const tabBarTop = await getTabBarTop(page);
        const endBox = await visibleEnd.boundingBox();
        expect(endBox, `end box missing on ${screen.tab}`).toBeTruthy();
        // last element bottom must not be behind tab bar top
        expect(
          endBox!.y + endBox!.height,
          `${screen.tab} @${vp.name}: content bottom ${endBox!.y + endBox!.height} should be <= tab bar top ${tabBarTop}`,
        ).toBeLessThanOrEqual(tabBarTop + 2);
      }
    });
  });
}
