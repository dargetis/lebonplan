import { useState, useCallback } from 'react';
import { AddressSelectionData } from '../types/address-selection.types';

export interface UseAddressSelectorReturn {
  isOpen: boolean;
  selectedAddress: AddressSelectionData | null;
  open: () => void;
  close: () => void;
  handleComplete: (address: AddressSelectionData) => void;
}

/**
 * Hook to manage global address selector state
 * Handles the flow between GPS/search choice and confirmation
 */
export function useAddressSelector(
  onComplete?: (address: AddressSelectionData) => void
): UseAddressSelectorReturn {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);

  const open = useCallback(() => {
    setIsOpen(true);
    setSelectedAddress(null);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setSelectedAddress(null);
  }, []);

  const handleComplete = useCallback(
    (address: AddressSelectionData) => {
      setSelectedAddress(address);
      if (onComplete) {
        onComplete(address);
      }
      close();
    },
    [onComplete, close]
  );

  return {
    isOpen,
    selectedAddress,
    open,
    close,
    handleComplete,
  };
}



