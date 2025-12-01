/**
 * Item builder utilities
 * Reduces redundancy in clothing item definitions
 */

/**
 * Create a clothing item with automatic category/zone/file inference
 */
export function createItem(key, config, category, zone) {
    const fileExt = config.file?.includes('.svg') ? '.svg' : '.png';
    const fileName = config.file || `${category}/${key}${fileExt}`;

    return {
        ...config,
        category,
        zone,
        file: fileName
    };
}

/**
 * Build items from simplified configuration
 */
export function buildItems(categoryConfig, category, zone) {
    const items = {};

    for (const [key, config] of Object.entries(categoryConfig)) {
        items[key] = createItem(key, config, category, zone);
    }

    return items;
}

/**
 * Flatten nested item structure into single object
 */
export function flattenItems(itemsByCategory) {
    const flattened = {};

    for (const category of Object.values(itemsByCategory)) {
        Object.assign(flattened, category);
    }

    return flattened;
}
