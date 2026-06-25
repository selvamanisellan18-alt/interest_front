import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* முதல் ஸ்கிரீன் லாகின் (index.tsx) */}
      <Stack.Screen name="index" />
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="customers" />
      <Stack.Screen name="loans" />
      <Stack.Screen name="payments" />
      <Stack.Screen name="calculator" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}