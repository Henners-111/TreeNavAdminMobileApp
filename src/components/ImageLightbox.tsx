import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { theme } from "@/src/theme/theme";

export function ImageLightbox({
  visible,
  uri,
  title,
  onClose,
}: {
  visible: boolean;
  uri: string | null;
  title?: string;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {title ?? "Image"}
          </Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.close}>
            <Feather name="x" size={20} color="#fff" />
          </Pressable>
        </View>

        <Pressable style={styles.content} onPress={onClose}>
          {!!uri && <Image source={{ uri }} style={styles.image} resizeMode="contain" />}
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
  },
  header: {
    paddingTop: 54,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    color: "#fff",
    fontWeight: "900",
    flex: 1,
    marginRight: 12,
  },
  close: {
    padding: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
    paddingBottom: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 18,
  },
});


