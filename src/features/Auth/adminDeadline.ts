import { createContext } from 'react';

// Local deadline calculated from the server's remaining lifetime.
export const AdminDeadline = createContext<number | null>(null);
