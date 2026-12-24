import { createContext, useContext } from 'react';
import type { MainView } from '../types';

/** The section on screen. Modals and rails take their palette from it. */
export const ViewContext = createContext<MainView>('database');
export const useView = () => useContext(ViewContext);
