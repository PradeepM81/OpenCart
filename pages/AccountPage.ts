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
        this.accountHeading = page.getByRole('heading', { name: 'My Account', exact: true }).first();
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
        const accountMenu = this.topNavigation.getByRole('button', { name: /My Account/ })
            .or(this.topNavigation.getByRole('link', { name: /My Account/ }))
            .first();
        await accountMenu.click();
        await this.topNavigation.getByRole('link', { name: 'Logout', exact: true }).click();
        return new LogoutPage(this.page);
    }
}
