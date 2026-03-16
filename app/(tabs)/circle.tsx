import { View, Text, StyleSheet } from 'react-native';

export default function CircleScreen() {
  return (
    <View style={styles.container}>
      <Text>Circle Screen</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});