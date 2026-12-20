import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { color } from '../../src/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: color.panel },
        headerTintColor: color.text,
        tabBarStyle: { backgroundColor: color.panel, borderTopColor: color.divider },
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.text3,
        sceneStyle: { backgroundColor: color.backdrop }
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Chats', tabBarIcon: ({ color: tint, size }) => <Ionicons name="chatbubbles" color={tint as string} size={size} /> }} />
      <Tabs.Screen name="swipes" options={{ title: 'Swipes', tabBarIcon: ({ color: tint, size }) => <Ionicons name="albums" color={tint as string} size={size} /> }} />
    </Tabs>
  );
}
