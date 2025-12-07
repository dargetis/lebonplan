/**
 * Address data from any source (GPS or Google Places)
 * Unified structure for both GPS and Google Places selections
 * - GPS: accuracy is the real device GPS accuracy
 * - Google Places: accuracy is set to 50m by default
 */
export interface AddressSelectionData {
  type: 'google_place' | 'gps';
  googlePlaceId: string;
  latitude: number;
  longitude: number;
  accuracy: number; // Always present: real GPS accuracy or 50m for Google Places
  formattedAddress: string;
  displayAddress: string;
  isCustomDisplayAddress: boolean;
  city: string; // Ville extraite depuis Google Places
}



