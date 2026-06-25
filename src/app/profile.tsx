import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import api, { getApiUrl } from "../utils/api";

interface ProfileData {
  id?: number;
  ownerName: string;
  shopName: string;
  phone: string;
  address: string;
  profileImageUrl?: string;
  signatureImageUrl?: string;
}

export default function ProfileScreen() {
  const router = useRouter();

  // Profile data state
  const [ownerName, setOwnerName] = useState("");
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  
  // Image URIs (either server URL or local picked URI)
  const [profileImgUri, setProfileImgUri] = useState<string | null>(null);
  const [signatureImgUri, setSignatureImgUri] = useState<string | null>(null);
  
  // Track if newly picked
  const [newProfilePicked, setNewProfilePicked] = useState(false);
  const [newSignaturePicked, setNewSignaturePicked] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchProfile = React.useCallback(async () => {
    Promise.resolve().then(() => setLoading(true));
    try {
      const activeUrl = await getApiUrl();
      
      const res = await api.get("/api/profile");
      if (res.data) {
        const p: ProfileData = res.data;
        setOwnerName(p.ownerName || "");
        setShopName(p.shopName || "");
        setPhone(p.phone || "");
        setAddress(p.address || "");
        
        if (p.profileImageUrl) {
          setProfileImgUri(`${activeUrl}${p.profileImageUrl}`);
        }
        if (p.signatureImageUrl) {
          setSignatureImgUri(`${activeUrl}${p.signatureImageUrl}`);
        }
      }
    } catch (err) {
      console.log("No profile setup yet, setting default or empty fields", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProfile();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchProfile]);

  const handlePickImage = async (target: "profile" | "signature") => {
    // Request gallery permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "கேலரியில் இருந்து படம் எடுக்க அனுமதி தேவை மாமே!");
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        allowsEditing: true,
        aspect: target === "profile" ? [1, 1] : [2, 1], // square for profile, wide for signature
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const pickedUri = result.assets[0].uri;
        if (target === "profile") {
          setProfileImgUri(pickedUri);
          setNewProfilePicked(true);
        } else {
          setSignatureImgUri(pickedUri);
          setNewSignaturePicked(true);
        }
      }
    } catch (error) {
      console.error("Image pick error:", error);
      Alert.alert("பிழை", "படம் எடுக்கும் போது பிழை ஏற்பட்டது.");
    }
  };

  const handleSaveProfile = async () => {
    if (!ownerName || !shopName || !phone) {
      Alert.alert("கவனிக்கவும்", "உரிமையாளர் பெயர், கடை பெயர், போன் நம்பர் கட்டாயம் தேவை!");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("ownerName", ownerName.trim());
      formData.append("shopName", shopName.trim());
      formData.append("phone", phone.trim());
      formData.append("address", address.trim());

      // Helper to append image to form data cross-platform
      const appendImage = async (key: string, localUri: string, filename: string) => {
        if (Platform.OS === "web") {
          const response = await fetch(localUri);
          const blob = await response.blob();
          formData.append(key, blob, filename);
        } else {
          formData.append(key, {
            uri: localUri,
            name: filename,
            type: "image/jpeg",
          } as any);
        }
      };

      if (profileImgUri && newProfilePicked) {
        await appendImage("profileImage", profileImgUri, "profile.jpg");
      }
      
      if (signatureImgUri && newSignaturePicked) {
        await appendImage("signatureImage", signatureImgUri, "signature.jpg");
      }

      // Endpoint: POST /api/profile/update
      await api.post("/api/profile/update", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      Alert.alert("வெற்றி", "ப்ரொஃபைல் விவரங்கள் சேமிக்கப்பட்டது! 🎉");
      setNewProfilePicked(false);
      setNewSignaturePicked(false);
      router.replace("/dashboard" as any);
    } catch (err: any) {
      console.error("Profile Save Error:", err);
      Alert.alert("தோல்வி", "ப்ரொஃபைலை சேமிக்க முடியவில்லை.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>◀️ Back</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>அமைப்புகள் (Profile)</Text>
        <View style={{ width: 60 }} />
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#ec4899" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          
          {/* Shop Details */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>கடை விவரங்கள் (Shop Details)</Text>

            <Text style={styles.label}>கடையின் பெயர் (Shop Name) *</Text>
            <TextInput
              style={styles.input}
              value={shopName}
              onChangeText={setShopName}
              placeholder="Ex: Sellan Finance"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.label}>உரிமையாளர் பெயர் (Owner/Father Name) *</Text>
            <TextInput
              style={styles.input}
              value={ownerName}
              onChangeText={setOwnerName}
              placeholder="Ex: Sellan"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.label}>தொடர்பு எண் (Phone Number) *</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="Ex: 9876543210"
              placeholderTextColor="#64748b"
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>கடை முகவரி (Address)</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              value={address}
              onChangeText={setAddress}
              placeholder="கடை முகவரி..."
              placeholderTextColor="#64748b"
              multiline
            />
          </View>

          {/* Upload Section */}
          <View style={[styles.sectionCard, { borderLeftColor: "#ec4899", borderLeftWidth: 4 }]}>
            <Text style={[styles.sectionTitle, { color: "#f472b6" }]}>
              புகைப்படம் & கையெழுத்து (Images)
            </Text>

            {/* Profile Image Pick */}
            <Text style={styles.imageSectionTitle}>1. உரிமையாளர் புகைப்படம் (Profile Photo)</Text>
            <View style={styles.imagePickRow}>
              {profileImgUri ? (
                <Image source={{ uri: profileImgUri }} style={styles.previewImage} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.placeholderText}>No Photo</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.pickBtn}
                onPress={() => handlePickImage("profile")}
              >
                <Text style={styles.pickBtnText}>கேலரி 🖼️</Text>
              </TouchableOpacity>
            </View>

            {/* Signature Pick */}
            <Text style={[styles.imageSectionTitle, { marginTop: 24 }]}>
              2. ரசீது கையெழுத்து (Authorized Signature)
            </Text>
            <View style={styles.imagePickRow}>
              {signatureImgUri ? (
                <Image source={{ uri: signatureImgUri }} style={[styles.previewImage, { width: 140, height: 70 }]} />
              ) : (
                <View style={[styles.imagePlaceholder, { width: 140, height: 70 }]}>
                  <Text style={styles.placeholderText}>No Signature</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.pickBtn}
                onPress={() => handlePickImage("signature")}
              >
                <Text style={styles.pickBtnText}>கேலரி 🖼️</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSaveProfile}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#0f172a" />
            ) : (
              <Text style={styles.submitBtnText}>ப்ரொஃபைல் சேமி (SAVE PROFILE)</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
  },
  navbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "#334155",
    backgroundColor: "#1e293b",
  },
  backButton: {
    backgroundColor: "#334155",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  backText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "bold",
  },
  navTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContainer: {
    padding: 16,
    gap: 16,
  },
  sectionCard: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#cbd5e1",
    marginBottom: 14,
  },
  label: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    padding: 12,
    color: "#f8fafc",
    fontSize: 14,
  },
  imageSectionTitle: {
    fontSize: 13,
    color: "#cbd5e1",
    fontWeight: "600",
    marginBottom: 10,
  },
  imagePickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  previewImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ec4899",
    backgroundColor: "#0f172a",
  },
  imagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f172a",
  },
  placeholderText: {
    color: "#475569",
    fontSize: 11,
    fontWeight: "bold",
  },
  pickBtn: {
    backgroundColor: "#334155",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#475569",
  },
  pickBtnText: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "bold",
  },
  submitBtn: {
    backgroundColor: "#ec4899",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 12,
    marginBottom: 20,
    shadowColor: "#ec4899",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: {
    color: "#0f172a",
    fontSize: 15,
    fontWeight: "bold",
  },
});
