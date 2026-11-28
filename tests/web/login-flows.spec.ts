import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { Helper } from '../../utils/helper';

const INVALID_LOGIN_WARNING = 'Warning: No match for E-Mail Address and/or Password.';

test('Valid Login Flow @master @sanity @regression @web', async ({
    page,
    homePage,
    loginPage,
    accountPage,
}) => {
    const { email, password } = Helper.getLoginDetails();

    await test.step('1) Open the application', async () => {
        expect(await homePage.isHomePageVisible()).toBeTruthy();
    });

    await test.step('2) Navigate to My Account > Login', async () => {
        await homePage.openLogin();
    });

    await test.step('3) Verify the login page is displayed', async () => {
        expect(await loginPage.isLoginPageVisible()).toBeTruthy();
    });

    await test.step('4-5) Submit configured customer credentials', async () => {
        await loginPage.login(email, password);
    });

    await test.step('6-8) Verify authenticated account dashboard', async () => {
        await expect(page).toHaveURL(/route=account\/account/);
        expect(await accountPage.isAccountDashboardVisible()).toBeTruthy();
    });

    console.log('Valid login flow completed successfully.');
});

test('Invalid Login Flow @master @regression @web', async ({
    page,
    homePage,
    loginPage,
}) => {
    const email = `invalid-${Date.now()}@example.test`;
    const password = RandomDataUtil.getPassword(12);

    await test.step('1) Open the application', async () => {
        expect(await homePage.isHomePageVisible()).toBeTruthy();
    });

    await test.step('2-3) Open and verify the login page', async () => {
        await homePage.openLogin();
        expect(await loginPage.isLoginPageVisible()).toBeTruthy();
    });

    await test.step('4-6) Reject invalid customer credentials', async () => {
        await loginPage.login(email, password);
        await expect(page.getByText(INVALID_LOGIN_WARNING, { exact: true })).toBeVisible();
    });

    await test.step('7) Verify the customer remains unauthenticated', async () => {
        await expect(page).toHaveURL(/route=account\/login/);
        const topNavigation = page.getByRole('navigation').first();
        await topNavigation.getByRole('button', { name: 'My Account' }).click();
        await expect(topNavigation.getByRole('link', { name: 'Login', exact: true })).toBeVisible();
        await expect(topNavigation.getByRole('link', { name: 'Logout', exact: true })).toHaveCount(0);
    });

    console.log('Invalid login was rejected as expected.');
});
