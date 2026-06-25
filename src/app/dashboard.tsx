import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Image,
  Alert,
  TextInput,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter, useFocusEffect } from "expo-router";
import api, { getApiUrl } from "../utils/api";

interface ProfileData {
  ownerName: string;
  shopName: string;
  phone: string;
  address: string;
  profileImageUrl?: string;
  signatureImageUrl?: string;
}

export default function DashboardScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [baseUrl, setBaseUrl] = useState("http://localhost:8080");
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [serverActive, setServerActive] = useState<boolean | null>(null);
  const [calcPrincipal, setCalcPrincipal] = useState("");
  const [calcRate, setCalcRate] = useState("1.50");

  const monthlyInterest = calcPrincipal && !isNaN(parseFloat(calcPrincipal)) && calcRate && !isNaN(parseFloat(calcRate))
    ? Math.round(parseFloat(calcPrincipal) * (parseFloat(calcRate) / 100))
    : 0;

  const fetchDashboardData = async () => {
    try {
      const activeUrl = await getApiUrl();
      setBaseUrl(activeUrl);

      // 1. Fetch Profile
      const profileRes = await api.get("/api/profile");
      if (profileRes.data) {
        setProfile(profileRes.data);
      }

      // 2. Fetch Customer Count
      const customerRes = await api.get("/api/customers", {
        params: { page: 0, size: 1 },
      });
      if (customerRes.data && typeof customerRes.data.totalElements === "number") {
        setCustomerCount(customerRes.data.totalElements);
      }
      
      setServerActive(true);
    } catch (err) {
      console.log("Dashboard fetch failed, server offline", err);
      setServerActive(false);
    }
  };

  // Re-run whenever the screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const handleLogout = async () => {
    Alert.alert(
      "வெளியேறு",
      "நிச்சயம் வெளியேற வேண்டுமா மாமே?",
      [
        { text: "இல்லை", style: "cancel" },
        {
          text: "ஆம்",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.removeItem("userToken");
            router.replace("/" as any);
          },
        },
      ]
    );
  };

  const shopName = profile?.shopName || "Sellan Finance";
  const ownerName = profile?.ownerName || "Sellan";
  const profileImg = profile?.profileImageUrl 
    ? `${baseUrl}${profile.profileImageUrl}` 
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {profileImg ? (
              <Image source={{ uri: profileImg }} style={styles.profilePic} />
            ) : (
              <View style={styles.profilePlaceholder}>
                <Text style={styles.profileText}>{ownerName[0]?.toUpperCase() || "S"}</Text>
              </View>
            )}
            <View>
              <Text style={styles.shopTitle}>{shopName}</Text>
              <Text style={styles.welcomeText}>வணக்கம், {ownerName} மாமே! 👋</Text>
            </View>
          </View>
          
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
            <Text style={styles.logoutText}>🚪</Text>
          </TouchableOpacity>
        </View>

        {/* Innovative Banner Card */}
        <View style={styles.bannerContainer}>
          <Image 
            source={require("../../assets/images/finance_banner.png")} 
            style={styles.bannerImage} 
            resizeMode="cover"
          />
          <View style={styles.bannerOverlay}>
            <View style={styles.glassBadge}>
              <Text style={styles.glassBadgeText}>PREMIUM FINANCE PORTAL</Text>
            </View>
            <Text style={styles.bannerTitle}>செல்லன் வட்டி மேலாண்மை</Text>
            <Text style={styles.bannerSubtitle}>சுலபமான கடன் பத்திரம் மற்றும் வட்டி வரவு மேலாண்மை</Text>
          </View>
        </View>

        {/* Live Gold & Silver Ticker */}
        <View style={styles.tickerContainer}>
          <View style={styles.tickerBadge}>
            <Text style={styles.tickerBadgeText}>LIVE RATES 📈</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tickerScroll}>
            <Text style={styles.tickerText}>
              🪙 22K தங்கம் (1g): <Text style={styles.tickerGold}>₹7,245</Text>
            </Text>
            <Text style={styles.tickerSeparator}>|</Text>
            <Text style={styles.tickerText}>
              🪙 24K தங்கம் (1g): <Text style={styles.tickerGold}>₹7,905</Text>
            </Text>
            <Text style={styles.tickerSeparator}>|</Text>
            <Text style={styles.tickerText}>
              💿 வெள்ளி (1g): <Text style={styles.tickerSilver}>₹98.50</Text>
            </Text>
            <Text style={styles.tickerSeparator}>|</Text>
            <Text style={styles.tickerText}>
              🤝 செல்லன் பைனான்ஸ்: <Text style={styles.tickerGold}>100% நம்பகத்தன்மை</Text>
            </Text>
          </ScrollView>
        </View>

        {/* Virtual Premium Gold Card */}
        <View style={styles.goldCard}>
          <View style={styles.goldCardHeader}>
            <View>
              <Text style={styles.goldCardBrand}>SELLAN PREMIUM</Text>
              <Text style={styles.goldCardCategory}>FINANCE PORTAL</Text>
            </View>
            <Text style={styles.goldCardChip}>⚜️</Text>
          </View>

          <View style={styles.goldCardBody}>
            <Text style={styles.goldCardNum}>**** **** **** 2026</Text>
          </View>

          <View style={styles.goldCardFooter}>
            <View>
              <Text style={styles.goldCardLabel}>உரிமையாளர்</Text>
              <Text style={styles.goldCardValue}>{ownerName.toUpperCase()}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.goldCardLabel}>வட்டி வீதம்</Text>
              <Text style={styles.goldCardValue}>1.50 பைசா (Std)</Text>
            </View>
          </View>
        </View>

        {/* Live Stats Row */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { borderLeftColor: "#3b82f6" }]}>
            <Text style={styles.statEmoji}>👥</Text>
            <View>
              <Text style={styles.statLabel}>கஸ்டமர்கள்</Text>
              <Text style={styles.statValue}>
                {customerCount !== null ? `${customerCount} நபர்` : "ஏற்றுகிறது..."}
              </Text>
            </View>
          </View>

          <View style={[styles.statCard, { borderLeftColor: serverActive ? "#10b981" : "#ef4444" }]}>
            <Text style={styles.statEmoji}>{serverActive ? "🟢" : "🔴"}</Text>
            <View>
              <Text style={styles.statLabel}>சர்வர் நிலை</Text>
              <Text style={[styles.statValue, { color: serverActive ? "#34d399" : "#f87171" }]}>
                {serverActive === null ? "சோதிக்கிறது..." : serverActive ? "ஆன்லைன்" : "ஆஃப்லைன்"}
              </Text>
            </View>
          </View>
        </View>

        {/* Action Grid Section */}
        <Text style={styles.sectionTitle}>விரைவுச் செயல்பாடுகள் (Quick Actions)</Text>
        <View style={styles.grid}>
          
          {/* Customers Screen */}
          <TouchableOpacity 
            style={[styles.gridCard, { borderLeftColor: "#3b82f6" }]} 
            onPress={() => router.push("/customers" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBg, { backgroundColor: "#2563eb25" }]}>
              <Text style={[styles.gridIcon, { color: "#3b82f6" }]}>👥</Text>
            </View>
            <Text style={styles.gridTitle}>கஸ்டமர்கள்</Text>
            <Text style={styles.gridDesc}>வாடிக்கையாளர் பட்டியல், தேடல் மற்றும் சேர்க்கை</Text>
          </TouchableOpacity>

          {/* New Loan Screen */}
          <TouchableOpacity 
            style={[styles.gridCard, { borderLeftColor: "#f59e0b" }]} 
            onPress={() => router.push("/loans" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBg, { backgroundColor: "#d9770625" }]}>
              <Text style={[styles.gridIcon, { color: "#f59e0b" }]}>📝</Text>
            </View>
            <Text style={styles.gridTitle}>புதிய கடன்</Text>
            <Text style={styles.gridDesc}>அசல் தொகை, பைசா வட்டி & பத்திரம் வழங்குதல்</Text>
          </TouchableOpacity>

          {/* Payments Screen */}
          <TouchableOpacity 
            style={[styles.gridCard, { borderLeftColor: "#10b981" }]} 
            onPress={() => router.push("/payments" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBg, { backgroundColor: "#05966925" }]}>
              <Text style={[styles.gridIcon, { color: "#10b981" }]}>💵</Text>
            </View>
            <Text style={styles.gridTitle}>வட்டி வசூல்</Text>
            <Text style={styles.gridDesc}>அசல்/வட்டி வரவு வைத்தல் & PDF பில் டவுன்லோட்</Text>
          </TouchableOpacity>

          {/* Calculator Screen */}
          <TouchableOpacity 
            style={[styles.gridCard, { borderLeftColor: "#8b5cf6" }]} 
            onPress={() => router.push("/calculator" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBg, { backgroundColor: "#7c3aed25" }]}>
              <Text style={[styles.gridIcon, { color: "#8b5cf6" }]}>🧮</Text>
            </View>
            <Text style={styles.gridTitle}>கால்குலேட்டர்</Text>
            <Text style={styles.gridDesc}>பாரம்பரிய தமிழ் முறைப்படி வட்டி கணக்கிடுதல்</Text>
          </TouchableOpacity>

          {/* Profile Screen */}
          <TouchableOpacity 
            style={[styles.gridCard, { borderLeftColor: "#ec4899", width: "100%" }]} 
            onPress={() => router.push("/profile" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBg, { backgroundColor: "#db277725" }]}>
              <Text style={[styles.gridIcon, { color: "#ec4899" }]}>⚙️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.gridTitle}>அமைப்புகள் (Profile)</Text>
              <Text style={styles.gridDesc}>உரிமையாளர் விவரம், முகவரி & பில் கையெழுத்து</Text>
            </View>
            <Text style={styles.arrowIcon}>➡️</Text>
          </TouchableOpacity>
        </View>

        {/* Mini Calculator Card Widget */}
        <View style={styles.miniCalcCard}>
          <Text style={styles.miniCalcTitle}>🧮 விரைவு வட்டி கணக்கீடு (Quick Interest Estimator)</Text>
          <Text style={styles.miniCalcSubtitle}>அசல் மற்றும் வட்டி விகிதத்தை உள்ளிட்டு மாதாந்திர வட்டியை உடனடியாக காண்க.</Text>
          
          <View style={styles.miniCalcForm}>
            <View style={styles.miniCalcField}>
              <Text style={styles.miniCalcLabel}>அசல் தொகை (Principal)</Text>
              <TextInput
                style={styles.miniCalcInput}
                placeholder="Ex: 100000"
                placeholderTextColor="#64748b"
                value={calcPrincipal}
                onChangeText={setCalcPrincipal}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.miniCalcField}>
              <Text style={styles.miniCalcLabel}>வட்டி பைசா (Paisa Rate)</Text>
              <TextInput
                style={styles.miniCalcInput}
                placeholder="Ex: 1.50"
                placeholderTextColor="#64748b"
                value={calcRate}
                onChangeText={setCalcRate}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.miniCalcResult}>
            <Text style={styles.miniCalcResultLabel}>மாதாந்திர வட்டி தொகை (Interest / Month)</Text>
            <Text style={styles.miniCalcResultVal}>
              ₹ {monthlyInterest.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {/* Footer Info */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Sellan Finance System v1.0</Text>
          <Text style={styles.footerSubText}>Server IP: {baseUrl}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a", // Dark Mode Charcoal
  },
  scrollContainer: {
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    marginTop: 10,
    backgroundColor: "#1e293b",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#334155",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  profilePic: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#f59e0b", // Gold border
  },
  profilePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#f59e0b",
    justifyContent: "center",
    alignItems: "center",
  },
  profileText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0f172a",
  },
  shopTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  welcomeText: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 2,
  },
  logoutButton: {
    padding: 10,
    backgroundColor: "#334155",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#475569",
  },
  logoutText: {
    fontSize: 18,
  },
  bannerContainer: {
    height: 160,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#f59e0b80", // Half transparent gold border
    position: "relative",
    shadowColor: "#f59e0b",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  bannerImage: {
    width: "100%",
    height: "100%",
    opacity: 0.85,
  },
  bannerOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15, 23, 42, 0.45)", // soft overlay
    padding: 16,
    justifyContent: "flex-end",
  },
  glassBadge: {
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    borderColor: "#f59e0b",
    borderWidth: 1,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 8,
  },
  glassBadgeText: {
    color: "#fbbf24",
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#ffffff",
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 6,
  },
  bannerSubtitle: {
    fontSize: 11,
    color: "#cbd5e1",
    marginTop: 4,
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 4,
  },
  statsContainer: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 4,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#1e293b",
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#334155",
    borderLeftWidth: 4,
  },
  statEmoji: {
    fontSize: 22,
  },
  statLabel: {
    fontSize: 11,
    color: "#94a3b8",
  },
  statValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#f8fafc",
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#cbd5e1",
    marginTop: 8,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  gridCard: {
    width: "48%",
    backgroundColor: "#1e293b",
    borderRadius: 20,
    padding: 16,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: "#334155",
    gap: 8,
    minHeight: 135,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  iconBg: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "flex-start",
  },
  gridIcon: {
    fontSize: 18,
  },
  gridTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  gridDesc: {
    fontSize: 11,
    color: "#94a3b8",
    lineHeight: 14,
  },
  arrowIcon: {
    fontSize: 16,
    color: "#cbd5e1",
    alignSelf: "center",
  },
  footer: {
    alignItems: "center",
    marginTop: 32,
    marginBottom: 16,
    gap: 4,
  },
  footerText: {
    color: "#475569",
    fontSize: 11,
    fontWeight: "500",
  },
  footerSubText: {
    color: "#334155",
    fontSize: 9,
  },
  tickerContainer: {
    flexDirection: "row",
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
    marginVertical: 4,
    overflow: "hidden",
  },
  tickerBadge: {
    backgroundColor: "#f59e0b20",
    borderColor: "#f59e0b",
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 10,
  },
  tickerBadgeText: {
    color: "#fbbf24",
    fontSize: 8,
    fontWeight: "bold",
  },
  tickerScroll: {
    alignItems: "center",
    gap: 12,
  },
  tickerText: {
    fontSize: 11,
    color: "#e2e8f0",
  },
  tickerGold: {
    color: "#fbbf24",
    fontWeight: "bold",
  },
  tickerSilver: {
    color: "#cbd5e1",
    fontWeight: "bold",
  },
  tickerSeparator: {
    color: "#475569",
    fontSize: 11,
  },
  goldCard: {
    backgroundColor: "#1e293b",
    borderRadius: 24,
    padding: 24,
    borderColor: "#f59e0b",
    borderWidth: 1.5,
    marginVertical: 4,
    shadowColor: "#f59e0b",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  goldCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  goldCardBrand: {
    fontSize: 16,
    fontWeight: "900",
    color: "#fbbf24",
    letterSpacing: 2,
  },
  goldCardCategory: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#94a3b8",
    letterSpacing: 1.5,
    marginTop: 2,
  },
  goldCardChip: {
    fontSize: 28,
  },
  goldCardBody: {
    marginVertical: 12,
  },
  goldCardNum: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#f8fafc",
    letterSpacing: 3,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  goldCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 12,
  },
  goldCardLabel: {
    fontSize: 9,
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  goldCardValue: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#fbbf24",
  },
  miniCalcCard: {
    backgroundColor: "#1e293b",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "#334155",
    marginVertical: 4,
  },
  miniCalcTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  miniCalcSubtitle: {
    fontSize: 10,
    color: "#94a3b8",
    marginTop: 4,
    lineHeight: 14,
  },
  miniCalcForm: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 16,
  },
  miniCalcField: {
    flex: 1,
  },
  miniCalcLabel: {
    fontSize: 10,
    color: "#cbd5e1",
    marginBottom: 6,
    fontWeight: "500",
  },
  miniCalcInput: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: "#f8fafc",
    fontSize: 14,
  },
  miniCalcResult: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderColor: "#f59e0b40",
    borderWidth: 1,
  },
  miniCalcResultLabel: {
    fontSize: 10,
    color: "#94a3b8",
  },
  miniCalcResultVal: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#f59e0b",
    marginTop: 4,
  },
});
