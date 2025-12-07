/**
 * Utility to format addresses from Google address components
 * 
 * This matches the Google Places API (New) Address Component structure
 * Documentation: https://developers.google.com/maps/documentation/places/web-service/place-details
 * Note: addressComponents still use long_name/short_name (snake_case) even in new API
 */

export interface AddressComponent {
    long_name?: string; // Old API format
    short_name?: string; // Old API format
    longText?: string; // New API format
    shortText?: string; // New API format
    types?: string[];
    languageCode?: string;
}

/**
 * Builds a readable address from Google address components
 * Falls back to formattedAddress if components are not available
 * 
 * @param addressComponents Array of address components from Google Places API
 * @param formattedAddress Fallback formatted address from Google
 * @returns Human-readable address string
 */
// Helper to get text from component (supports both old and new API formats)
function getLongText(comp: AddressComponent | undefined): string | undefined {
    if (!comp) return undefined;
    return comp.longText || comp.long_name;
}

// Helper to safely check if types array includes a value
function hasType(comp: AddressComponent, type: string): boolean {
    return !!(comp.types && Array.isArray(comp.types) && comp.types.includes(type));
}

export function buildReadableAddress(
    addressComponents: AddressComponent[],
    formattedAddress: string
): string {
    if (!addressComponents || addressComponents.length === 0) {
        return formattedAddress;
    }

    // Extract key components (supports both old and new API formats)
    const streetNumber = getLongText(addressComponents.find(comp =>
        hasType(comp, 'street_number')
    ));

    const route = getLongText(addressComponents.find(comp =>
        hasType(comp, 'route')
    ));

    const locality = getLongText(addressComponents.find(comp =>
        hasType(comp, 'locality')
    ));

    const administrativeAreaLevel1 = getLongText(addressComponents.find(comp =>
        hasType(comp, 'administrative_area_level_1')
    ));

    const postalCode = getLongText(addressComponents.find(comp =>
        hasType(comp, 'postal_code')
    ));

    const country = getLongText(addressComponents.find(comp =>
        hasType(comp, 'country')
    ));

    // Build address parts
    const parts: string[] = [];

    // Street address
    if (streetNumber && route) {
        parts.push(`${streetNumber} ${route}`);
    } else if (route) {
        parts.push(route);
    } else if (streetNumber) {
        parts.push(streetNumber);
    }

    // City or administrative area
    if (locality) {
        parts.push(locality);
    } else if (administrativeAreaLevel1) {
        parts.push(administrativeAreaLevel1);
    }

    // Postal code
    if (postalCode) {
        parts.push(postalCode);
    }

    // Country
    if (country) {
        parts.push(country);
    }

    // If we have meaningful parts, join them; otherwise fall back to formattedAddress
    if (parts.length > 0) {
        return parts.join(', ');
    }

    return formattedAddress;
}



