import { useDispatch } from 'react-redux';
import type { CoreDispatch } from './types';

/**
 * Typed dispatch usable from any feature.
 * Features select state with their own slice-local root types
 * (e.g. `(s: ProjectsRootState) => …`) so they never import the app's RootState.
 */
export const useAppDispatch = useDispatch.withTypes<CoreDispatch>();
