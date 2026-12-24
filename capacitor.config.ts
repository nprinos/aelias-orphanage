import type { CapacitorConfig } from '@capacitor/cli';

// Native iOS wrapper (iPad & iPhone, landscape only). See IOS_SETUP.md.
const config: CapacitorConfig = {
  appId: 'ch.prinos.aeliasorphanage',
  appName: "Aelia's Orphanage",
  webDir: 'dist',
  backgroundColor: '#f6dfbb',
  ios: {
    backgroundColor: '#f6dfbb',
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: false,
    zoomEnabled: false,
    preferredContentMode: 'mobile',
  },
};

export default config;
