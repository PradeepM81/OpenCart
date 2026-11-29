import { Locator, Page } from '@playwright/test';

export class HomePage {
    private readonly page: Page;

    // Locators
    private readonly accountMenu: Locator;
    private readonly searchBox: Locator;
    private readonly shoppingCartLink: Locator;
    private readonly featuredHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        const topNavigation = page.getByRole('navigation').first();
        this.accountMenu = topNavigation.getByRole('button', { name: /My Account/ })
            .or(topNavigation.getByRole('link', { name: /My Account/ }))
            .first();
        this.searchBox = page.getByPlaceholder('Search', { exact: true });
        this.shoppingCartLink = topNavigation.getByRole('link', { name: /Shopping Cart/ });
        this.featuredHeading = page.getByRole('heading', { name: 'Featured', exact: true });
    }

    /**
     * Opens the registration page from the account menu.
     */
    async openRegistration(): Promise<void> {
        await this.accountMenu.click();
        await this.page.getByRole('link', { name: 'Register', exact: true }).click();
    }

    /**
     * Opens the login page from the account menu.
     */
    async openLogin(): Promise<void> {
        await this.accountMenu.click();
        await this.page.getByRole('link', { name: 'Login', exact: true }).click();
    }

    /**
     * Searches the product catalog.
     * @param productName - Product name to search for
     */
    async searchFor(productName: string): Promise<void> {
        await this.searchBox.fill(productName);
        await this.searchBox.press('Enter');
    }

    /**
     * Opens the shopping cart.
     */
    async openShoppingCart(): Promise<void> {
        await this.shoppingCartLink.click();
    }

    /**
     * Verifies the home page is displayed.
     * @returns Promise<boolean> - true when the featured products heading is visible
     */
    async isHomePageVisible(): Promise<boolean> {
        return this.featuredHeading.isVisible();
    }
}
