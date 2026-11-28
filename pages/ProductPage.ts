import { Locator, Page } from '@playwright/test';

export class ProductPage {
    private readonly page: Page;

    // Locators
    private readonly quantityField: Locator;
    private readonly addToCartButton: Locator;
    private readonly addedToCartMessage: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.quantityField = page.locator('#input-quantity');
        this.addToCartButton = page.getByRole('button', { name: 'Add to Cart', exact: true });
        this.addedToCartMessage = page.getByText('Success: You have added', { exact: false });
    }

    /**
     * Verifies the product details page and price are displayed.
     * @param productName - Expected product name
     * @param productPrice - Expected displayed product price
     * @returns Promise<boolean> - true when both values are visible
     */
    async areProductDetailsVisible(productName: string, productPrice: string): Promise<boolean> {
        const productHeading = this.page.getByRole('heading', { name: productName, exact: true });
        const priceHeading = this.page.getByRole('heading', { name: productPrice, exact: true });
        return (await productHeading.isVisible()) && (await priceHeading.isVisible());
    }

    /**
     * Sets product quantity and adds the product to the cart.
     * @param quantity - Quantity to add
     */
    async addToCart(quantity: string): Promise<void> {
        await this.quantityField.fill(quantity);
        await this.addToCartButton.click();
    }

    /**
     * Verifies the product-added confirmation is displayed.
     * @returns Promise<boolean> - true when the success message is visible
     */
    async isProductAddedToCart(): Promise<boolean> {
        await this.addedToCartMessage.waitFor({ state: 'visible' });
        return true;
    }
}
