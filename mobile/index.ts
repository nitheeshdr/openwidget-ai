import { registerRootComponent } from 'expo';

import { Platform } from 'react-native';
import { registerWidgetTaskHandler } from 'react-native-android-widget';

import App from './App';
import { widgetTaskHandler } from './src/homeWidget';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// Home-screen widgets: Android calls this headless task to draw them (a no-op in Expo Go).
if (Platform.OS === 'android') registerWidgetTaskHandler(widgetTaskHandler);
