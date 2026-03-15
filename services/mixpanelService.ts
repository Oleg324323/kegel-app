import { Mixpanel } from 'mixpanel-react-native';

// Initialize Mixpanel with token (autocapture disabled as per config)
const trackAutomaticEvents = false;
const mixpanel = new Mixpanel('873ff11744dd4d59738f96a06b3117d0', trackAutomaticEvents);

let isInitialized = false;

export const initializeMixpanel = async () => {
  if (!isInitialized) {
    await mixpanel.init();
    isInitialized = true;
    console.log('✅ Mixpanel initialized');
  }
};

export const identifyUser = (userId: string) => {
  mixpanel.identify(userId);
  console.log('👤 Mixpanel user identified:', userId);
};

export const trackEvent = (eventName: string, properties?: Record<string, any>) => {
  mixpanel.track(eventName, properties);
  console.log('📊 Mixpanel event tracked:', eventName, properties);
};

export const setUserProperties = (properties: Record<string, any>) => {
  Object.entries(properties).forEach(([key, value]) => {
    mixpanel.getPeople().set(key, value);
  });
  console.log('👤 Mixpanel user properties set:', properties);
};

export default mixpanel;
