import { Locator, Page } from '@playwright/test';
import { AccountPage } from './AccountPage';

export class RegisterPage {
    private readonly page: Page;

    // Locators
    private readonly firstNameField: Locator;
    private readonly lastNameField: Locator;
    private readonly emailField: Locator;
    private readonly telephoneField: Locator;
    private readonly passwordField: Locator;
    private readonly passwordConfirmField: Locator;
    private readonly privacyPolicyCheckbox: Locator;
    private readonly submitButton: Locator;
    private readonly continueLink: Locator;
    private readonly accountCreatedHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.firstNameField = page.getByPlaceholder('First Name', { exact: true });
        this.lastNameField = page.getByPlaceholder('Last Name', { exact: true });
        this.emailField = page.getByPlaceholder('E-Mail', { exact: true });
        this.telephoneField = page.getByPlaceholder('Telephone', { exact: true });
        this.passwordField = page.getByPlaceholder('Password', { exact: true });
        this.passwordConfirmField = page.getByPlaceholder('Password Confirm', { exact: true });
        this.privacyPolicyCheckbox = page.locator('input[name="agree"]');
        this.submitButton = page.getByRole('button', { name: 'Continue', exact: true });
        this.continueLink = page.getByRole('link', { name: 'Continue', exact: true });
        this.accountCreatedHeading = page.getByRole('heading', {
            name: 'Your Account Has Been Created!',
            exact: true,
        });
    }

    /**
     * Fills and submits the new customer registration form.
     * @param firstName - Customer first name
     * @param lastName - Customer last name
     * @param email - Unique customer email
     * @param telephone - Customer telephone number
     * @param password - Customer password
     */
    async register(
        firstName: string,
        lastName: string,
        email: string,
        telephone: string,
        password: string,
    ): Promise<void> {
        await this.firstNameField.fill(firstName);
        await this.lastNameField.fill(lastName);
        await this.emailField.fill(email);
        if (await this.telephoneField.count()) {
            await this.telephoneField.fill(telephone);
        }
        await this.passwordField.fill(password);
        if (await this.passwordConfirmField.count()) {
            await this.passwordConfirmField.fill(password);
        }
        await this.privacyPolicyCheckbox.check();
        await this.submitButton.click();
    }

    /**
     * Verifies the registration confirmation is displayed.
     * @returns Promise<boolean> - true when the account-created heading is visible
     */
    async isRegistrationSuccessful(): Promise<boolean> {
        await this.accountCreatedHeading.waitFor({ state: 'visible' });
        return true;
    }

    /**
     * Continues from the registration confirmation to the account dashboard.
     * @returns Promise<AccountPage> - Account dashboard page object
     */
    async continueToAccount(): Promise<AccountPage> {
        await this.continueLink.click();
        return new AccountPage(this.page);
    }
}
