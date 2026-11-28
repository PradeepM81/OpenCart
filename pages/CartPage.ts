import { Locator, Page } from '@playwright/test';

export type CartProductDetails = {
    quantity: string;
    unitPrice: string;
    lineTotal: string;
};

export class CartPage {
    private readonly page: Page;

    // Locators
    private readonly cartHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.cartHeading = page.getByRole('heading', { name: /^Shopping Cart/ });
    }

    /**
     * Verifies the shopping cart page is displayed.
     * @returns Promise<boolean> - true when the cart heading is visible
     */
    async isCartPageVisible(): Promise<boolean> {
        return this.cartHeading.isVisible();
    }

    /**
     * Checks whether a product appears in the cart.
     * @param productName - Product name to find
     * @returns Promise<boolean> - true when the product row is visible
     */
    async isProductInCart(productName: string): Promise<boolean> {
        return this.productRow(productName).isVisible();
    }

    /**
     * Reads quantity and price details for a cart product.
     * @param productName - Product name to read
     * @returns Promise<CartProductDetails> - Cart quantity, unit price, and line total
     */
    async getProductDetails(productName: string): Promise<CartProductDetails> {
        const row = this.productRow(productName);
        const cells = row.getByRole('cell');
        return {
            quantity: await row.locator('input[name="quantity"]').inputValue(),
            unitPrice: (await cells.nth(3).innerText()).trim(),
            lineTotal: (await cells.nth(4).innerText()).trim(),
        };
    }

    /**
     * Reads the displayed cart total.
     * @returns Promise<string> - Cart total text
     */
    async getCartTotal(): Promise<string> {
        const totalRow = this.page
            .getByRole('row')
            .filter({ has: this.page.getByText('Total', { exact: true }) });
        return (await totalRow.getByRole('cell').last().innerText()).trim();
    }

    private productRow(productName: string): Locator {
        return this.page
            .getByRole('row')
            .filter({ has: this.page.getByRole('link', { name: productName, exact: true }) });
    }
}
