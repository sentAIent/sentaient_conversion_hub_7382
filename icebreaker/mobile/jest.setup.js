import '@testing-library/jest-native/extend-expect';

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  return {
    __esModule: true,
    Ionicons: () => React.createElement('Ionicons', null),
    MaterialIcons: () => React.createElement('MaterialIcons', null),
  };
}, { virtual: true });

jest.mock('expo-blur', () => {
  const React = require('react');
  return {
    __esModule: true,
    BlurView: (props: any) => React.createElement('BlurView', props, props.children),
  };
}, { virtual: true });

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(() => Promise.resolve({ coords: { latitude: 37.7749, longitude: -122.4194 } })),
}), { virtual: true });

jest.mock('react-native-worklets', () => ({}), { virtual: true });

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  return {
    __esModule: true,
    default: {
      View,
      Text,
      createAnimatedComponent: (c: any) => c,
    },
    useSharedValue: (v: any) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withRepeat: (v: any) => v,
    withSequence: (v: any) => v,
    withTiming: (v: any) => v,
    withSpring: (v: any) => v,
    Easing: { linear: jest.fn(), ease: jest.fn(), out: jest.fn((fn: any) => fn), inOut: jest.fn((fn: any) => fn) },
  };
}, { virtual: true });
