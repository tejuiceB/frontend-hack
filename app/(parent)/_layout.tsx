import { Stack } from 'expo-router';
import React from 'react';

export default function ParentLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="portal" />
      <Stack.Screen name="auth" />
      <Stack.Screen name="consent" />
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="parent-learning" />
      <Stack.Screen name="parent-career" />
      <Stack.Screen name="parent-applications" />
      <Stack.Screen name="parent-skills" />
      <Stack.Screen name="parent-activity" />
      <Stack.Screen name="parent-controls" />
      <Stack.Screen name="student-consent" />
    </Stack>
  );
}
