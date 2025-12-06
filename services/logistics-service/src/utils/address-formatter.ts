/**
 * Utility to format addresses from Google address components
 * 
 * This matches the Google Places API (New) Address Component structure
 * Documentation: https://developers.google.com/maps/documentation/places/web-service/place-details
 * Note: addressComponents still use long_name/short_name (snake_case) even in new API
 */

export interface AddressComponent {
    long_name: string;
    short_name: string;
    types: string[];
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
export function buildReadableAddress(
    addressComponents: AddressComponent[],
    formattedAddress: string
): string {
    if (!addressComponents || addressComponents.length === 0) {
        return formattedAddress;
    }

    // Extract key components (addressComponents use long_name even in new API)
    const streetNumber = addressComponents.find(comp =>
        comp.types.includes('street_number')
    )?.long_name;

    const route = addressComponents.find(comp =>
        comp.types.includes('route')
    )?.long_name;

    const locality = addressComponents.find(comp =>
        comp.types.includes('locality')
    )?.long_name;

    const administrativeAreaLevel1 = addressComponents.find(comp =>
        comp.types.includes('administrative_area_level_1')
    )?.long_name;

    const postalCode = addressComponents.find(comp =>
        comp.types.includes('postal_code')
    )?.long_name;

    const country = addressComponents.find(comp =>
        comp.types.includes('country')
    )?.long_name;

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



