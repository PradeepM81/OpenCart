import { Locator, Page } from '@playwright/test';
import { ProductPage } from './ProductPage';

export class SearchResultsPage {
    private readonly page: Page;
    private readonly pageHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.pageHeading = page.getByRole('heading', { name: /^Search -/ });
    }

    /**
     * Verifies the requested product appears in search results.
     * @param productName - Product name to find
     * @returns Promise<boolean> - true when the product link is visible
     */
    async isProductListed(productName: string): Promise<boolean> {
        return this.productHeading(productName).isVisible();
    }

    /**
     * Opens a product from the search results.
     * @param productName - Product name to open
     * @returns Promise<ProductPage> - Product details page object
     */
    async openProduct(productName: string): Promise<ProductPage> {
        await this.productHeading(productName)
            .getByRole('link', { name: productName, exact: true })
            .click();
        return new ProductPage(this.page);
    }

    /**
     * Verifies the product search results page is displayed.
     * @returns Promise<boolean> - true when the search heading is visible
     */
    async isSearchResultsPageVisible(): Promise<boolean> {
        return this.pageHeading.isVisible();
    }

    private productHeading(productName: string): Locator {
        return this.page.getByRole('heading', { name: productName, exact: true });
    }
}
