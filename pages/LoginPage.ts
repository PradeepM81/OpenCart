import { Locator, Page } from '@playwright/test';
import { AccountPage } from './AccountPage';

export class LoginPage {
    private readonly page: Page;

    // Locators
    private readonly emailField: Locator;
    private readonly passwordField: Locator;
    private readonly loginButton: Locator;
    private readonly returningCustomerHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.emailField = page.locator('#input-email');
        this.passwordField = page.locator('#input-password');
        this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
        this.returningCustomerHeading = page.getByRole('heading', {
            name: 'Returning Customer',
            exact: true,
        });
    }

    /**
     * Verifies the login page is displayed.
     * @returns Promise<boolean> - true when the returning-customer heading is visible
     */
    async isLoginPageVisible(): Promise<boolean> {
        return this.returningCustomerHeading.isVisible();
    }

    /**
     * Submits customer credentials.
     * @param email - Customer email address
     * @param password - Customer password
     * @returns Promise<AccountPage> - Account dashboard page object
     */
    async login(email: string, password: string): Promise<AccountPage> {
        await this.emailField.fill(email);
        await this.passwordField.fill(password);
        await this.loginButton.click();
        return new AccountPage(this.page);
    }
}
