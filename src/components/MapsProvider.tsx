import React, { createContext, useContext, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import type { Language } from '../types';

const MapsAvailabilityContext = createContext<boolean>(false);

export function useMapsAvailable(): boolean {
  return useContext(MapsAvailabilityContext);
}

interface MapsProviderProps {
  language: Language;
  children: React.ReactNode;
}

const LIBRARIES: string[] = ['marker', 'places', 'routes'];

export const MapsProvider: React.FC<MapsProviderProps> = ({ language, children }) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  const [initialLanguage] = useState<Language>(language);

  if (!apiKey) {
    return (
      <MapsAvailabilityContext.Provider value={false}>
        {children}
      </MapsAvailabilityContext.Provider>
    );
  }

  return (
    <MapsAvailabilityContext.Provider value={true}>
      <APIProvider
        apiKey={apiKey}
        region="LK"
        language={initialLanguage}
        libraries={LIBRARIES}
      >
        {children}
      </APIProvider>
    </MapsAvailabilityContext.Provider>
  );
};
