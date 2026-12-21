import { createContext, useContext, type ReactNode } from 'react';
import { FixtureTransport } from './fixture';
import type { Transport } from './types';

const fixture = new FixtureTransport();

const TransportContext = createContext<Transport>(fixture);

export const TransportProvider = ({ children }: { children: ReactNode }) => <TransportContext.Provider value={fixture}>{children}</TransportContext.Provider>;

export const useTransport = (): Transport => useContext(TransportContext);
