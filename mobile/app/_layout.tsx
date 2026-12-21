import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TransportProvider } from '../src/transport/context';
import { color } from '../src/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.backdrop }}>
      <TransportProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerStyle: { backgroundColor: color.panel }, headerShadowVisible: false, headerTintColor: color.text, contentStyle: { backgroundColor: color.backdrop } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="thread/[id]" options={{ title: '' }} />
          <Stack.Screen name="page" options={{ presentation: 'fullScreenModal', headerShown: false }} />
        </Stack>
      </TransportProvider>
    </GestureHandlerRootView>
  );
}
