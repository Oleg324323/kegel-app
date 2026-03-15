import { View } from "react-native";

// Minimal placeholder route that prevents "Unmatched Route" error during app startup.
// The splash screen logic in _layout.tsx handles all routing - this just provides
// a dark blue background while the splash screen is visible.
export default function Index() {
  return <View style={{ flex: 1, backgroundColor: '#030915' }} />;
}