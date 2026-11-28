import { Locator, Page } from '@playwright/test';
import { LogoutPage } from './LogoutPage';

export class AccountPage {
    private readonly page: Page;

    // Locators
    private readonly accountHeading: Locator;
    private readonly topNavigation: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.accountHeading = page.getByRole('main').getByRole('heading', { name: 'My Account', exact: true });
        this.topNavigation = page.getByRole('navigation').first();
    }

    /**
     * Verifies the authenticated account dashboard is displayed.
     * @returns Promise<boolean> - true when the account heading is visible
     */
    async isAccountDashboardVisible(): Promise<boolean> {
        await this.accountHeading.waitFor({ state: 'visible' });
        return true;
    }

    /**
     * Logs out through the account menu.
     * @returns Promise<LogoutPage> - Logout confirmation page object
     */
    async logout(): Promise<LogoutPage> {
        await this.topNavigation.getByRole('button', { name: 'My Account' }).click();
        await this.topNavigation.getByRole('link', { name: 'Logout', exact: true }).click();
        return new LogoutPage(this.page);
    }
}
