/// <reference types="vite/client" />
import type { BavaNexusAPI } from '@shared/types';

declare global {
  interface Window {
    bavaNexus?: BavaNexusAPI;
  }
}
