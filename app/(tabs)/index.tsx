import { View, Text } from "react-native";

export default function HomeScreen() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#F4F8F6",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: 32, fontWeight: "600" }}>
        Tefillah 🙏
      </Text>

      <Text style={{ marginTop: 10 }}>
        Your prayer life companion
      </Text>
    </View>
  );
}