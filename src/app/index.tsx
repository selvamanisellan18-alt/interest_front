import React, { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import api, { getApiUrl, setApiUrl } from "../utils/api";

export default function LoginScreen() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState("http://localhost:8080");
  const [isUsernameFocused, setIsUsernameFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    const checkLoginStatus = async () => {
      const token = await AsyncStorage.getItem("userToken");
      if (token) {
        router.replace("/dashboard" as any);
      }
      const savedUrl = await getApiUrl();
      setServerUrl(savedUrl);
    };
    checkLoginStatus();
  }, [router]);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert("கவனிக்கவும்", "Username மற்றும் Password உள்ளிடவும் மாமே!");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/api/auth/login", {
        username: username.trim(),
        password: password,
      });

      if (response.data.token) {
        // Save token and navigate
        await AsyncStorage.setItem("userToken", response.data.token);
        Alert.alert("வெற்றி", "உள்நுழைவு வெற்றிகரமாக முடிந்தது! 🎉");
        router.replace("/dashboard" as any);
      } else {
        Alert.alert("தோல்வி", "சரியான டோக்கன் கிடைக்கவில்லை.");
      }
    } catch (error: any) {
      console.error("Login Error:", error);
      const errMsg = error.response?.data?.message || "சர்வர் உடன் இணைக்க முடியவில்லை. IP-ஐ சரிபார்க்கவும்.";
      Alert.alert("உள்நுழைவு தோல்வி", errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    try {
      const formatted = await setApiUrl(serverUrl);
      setServerUrl(formatted);
      setShowConfig(false);
      Alert.alert("வெற்றி", `சர்வர் முகவரி சேமிக்கப்பட்டது:\n${formatted}`);
    } catch (err) {
      console.error("Save config error:", err);
      Alert.alert("தோல்வி", "சர்வர் முகவரியை சேமிக்க முடியவில்லை.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {/* Gear Icon for server IP config */}
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => setShowConfig(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.settingsIcon}>⚙️ Server IP</Text>
          </TouchableOpacity>

          <View style={styles.cardContainer}>
            <View style={styles.logoContainer}>
              <Image
                source={require("../../assets/images/logo-glow.png")}
                style={styles.logoImage}
                resizeMode="contain"
              />
              <Text style={styles.title}>Sellan Finance</Text>
              <Text style={styles.subtitle}>அன்பான வட்டி கணக்கு மேலாண்மை</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>பயனர் பெயர் (Username)</Text>
              <TextInput
                style={[
                  styles.input,
                  isUsernameFocused && styles.inputFocused,
                ]}
                placeholder="Ex: sellan"
                placeholderTextColor="#a0aec0"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                onFocus={() => setIsUsernameFocused(true)}
                onBlur={() => setIsUsernameFocused(false)}
              />

              <Text style={styles.label}>கடவுச்சொல் (Password)</Text>
              <TextInput
                style={[
                  styles.input,
                  isPasswordFocused && styles.inputFocused,
                ]}
                placeholder="••••••••••••"
                placeholderTextColor="#a0aec0"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                onFocus={() => setIsPasswordFocused(true)}
                onBlur={() => setIsPasswordFocused(false)}
              />

              <TouchableOpacity
                style={styles.button}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color="#0f172a" size="small" />
                ) : (
                  <Text style={styles.buttonText}>உள்நுழை (LOGIN)</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Config Modal */}
      <Modal visible={showConfig} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>சர்வர் வடிவமைப்பு (Server Config)</Text>
            <Text style={styles.modalDescription}>
              மொபைல் போனில் டெஸ்ட் செய்யும் போது, உங்கள் லேப்டாப்பின் வைஃபை IP-ஐ இங்கு போட வேண்டும்.
            </Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. http://192.168.1.5:8080"
              placeholderTextColor="#a0aec0"
              value={serverUrl}
              onChangeText={setServerUrl}
              autoCapitalize="none"
              keyboardType="url"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCloseBtn]}
                onPress={() => setShowConfig(false)}
              >
                <Text style={styles.modalCloseText}>மூடு</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, styles.modalSaveBtn]}
                onPress={handleSaveConfig}
              >
                <Text style={styles.modalSaveText}>சேமி</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a", // Charcoal Slate Dark Mode
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  settingsButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 10 : 20,
    right: 20,
    backgroundColor: "#1e293b",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#334155",
    zIndex: 10,
  },
  settingsIcon: {
    color: "#e2e8f0",
    fontWeight: "600",
    fontSize: 12,
  },
  cardContainer: {
    backgroundColor: "#1e293b",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  logoImage: {
    width: 96,
    height: 96,
    marginBottom: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#f8fafc",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#94a3b8",
    textAlign: "center",
  },
  form: {},
  label: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1.5,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    color: "#f8fafc",
    fontSize: 16,
  },
  inputFocused: {
    borderColor: "#f59e0b",
  },
  button: {
    backgroundColor: "#f59e0b", // Gold Accent Button
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 32,
    shadowColor: "#f59e0b",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    color: "#0f172a",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "center",
    padding: 24,
  },
  modalContent: {
    backgroundColor: "#1e293b",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: "#334155",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#f8fafc",
    marginBottom: 12,
  },
  modalDescription: {
    fontSize: 13,
    color: "#94a3b8",
    marginBottom: 20,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 10,
    padding: 12,
    color: "#f8fafc",
    fontSize: 15,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
  },
  modalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 80,
    alignItems: "center",
  },
  modalCloseBtn: {
    backgroundColor: "#334155",
  },
  modalCloseText: {
    color: "#e2e8f0",
    fontWeight: "600",
  },
  modalSaveBtn: {
    backgroundColor: "#f59e0b",
  },
  modalSaveText: {
    color: "#0f172a",
    fontWeight: "bold",
  },
});
