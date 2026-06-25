import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import api from "../utils/api";

export default function CalculatorScreen() {
  const router = useRouter();

  // Inputs
  const [principal, setPrincipal] = useState("10000");
  const [ratePaisa, setRatePaisa] = useState("1.50");
  const [startDate, setStartDate] = useState("2025-01-01");
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);

  // Results
  const [loading, setLoading] = useState(false);
  const [localResults, setLocalResults] = useState<{
    months: number;
    days: number;
    interestPerMonth: number;
    totalInterest: number;
    totalAmount: number;
  } | null>(null);

  const [serverResults, setServerResults] = useState<{
    monthsCalculated: number;
    interestPerMonth: number;
    totalInterest: number;
    totalAmountToPay: number;
  } | null>(null);

  const calculateLocal = React.useCallback(() => {
    const p = parseFloat(principal);
    const r = parseFloat(ratePaisa);
    if (isNaN(p) || isNaN(r) || !startDate || !endDate) {
      setLocalResults(null);
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
      setLocalResults(null);
      return;
    }

    // Traditional Finance Date Math (Borrowing system)
    let startYear = start.getFullYear();
    let startMonth = start.getMonth() + 1; // 1-indexed
    let startDay = start.getDate();

    let endYear = end.getFullYear();
    let endMonth = end.getMonth() + 1;
    let endDay = end.getDate();

    let dayDiff = endDay - startDay;
    let monthDiff = endMonth - startMonth;
    let yearDiff = endYear - startYear;

    if (dayDiff < 0) {
      dayDiff += 30;
      monthDiff -= 1;
    }
    if (monthDiff < 0) {
      monthDiff += 12;
      yearDiff -= 1;
    }

    const totalMonths = yearDiff * 12 + monthDiff;
    const totalDays = dayDiff;

    // Formulas
    const monthlyInterest = p * (r / 100);
    // 1 day vatti = monthlyInterest / 30
    const timeFactor = totalMonths + (totalDays / 30);
    const totalInterest = monthlyInterest * timeFactor;
    const totalAmount = p + totalInterest;

    setLocalResults({
      months: totalMonths,
      days: totalDays,
      interestPerMonth: monthlyInterest,
      totalInterest: Number(totalInterest.toFixed(2)),
      totalAmount: Number(totalAmount.toFixed(2)),
    });
  }, [principal, ratePaisa, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      calculateLocal();
    }, 0);
    return () => clearTimeout(timer);
  }, [calculateLocal]);

  const checkWithServer = async () => {
    const p = parseFloat(principal);
    const r = parseFloat(ratePaisa);
    if (isNaN(p) || isNaN(r) || !startDate || !endDate) {
      Alert.alert("பிழை", "விவரங்களை சரியாக உள்ளிடவும்!");
      return;
    }

    setLoading(true);
    setServerResults(null);
    try {
      // Endpoint: POST /api/calculator/calculate
      const res = await api.post("/api/calculator/calculate", {
        principalAmount: p,
        interestRatePaisa: r,
        startDate: startDate,
        endDate: endDate,
      });

      if (res.data) {
        setServerResults(res.data);
      }
    } catch (err) {
      console.error(err);
      Alert.alert("தோல்வி", "சர்வர் கணக்கீடு செய்ய முடியவில்லை.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>◀️ Back</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>வட்டி கால்குலேட்டர்</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Input Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>விவரங்களை உள்ளிடவும் (Input Details)</Text>

          <Text style={styles.label}>அசல் தொகை (Principal Amount - ₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={principal}
            onChangeText={setPrincipal}
            placeholder="Ex: 10000"
            placeholderTextColor="#64748b"
          />

          <Text style={styles.label}>வட்டி பைசா (Interest Paisa - 100 ரூபாய்க்கு)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ratePaisa}
            onChangeText={setRatePaisa}
            placeholder="Ex: 1.50"
            placeholderTextColor="#64748b"
          />

          <Text style={styles.label}>கொடுத்த தேதி (Start Date - YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={startDate}
            onChangeText={setStartDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
          />

          <Text style={styles.label}>வாங்குற தேதி (End Date - YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={endDate}
            onChangeText={setEndDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
          />
        </View>

        {/* Local Results Card */}
        {localResults && (
          <View style={[styles.sectionCard, { borderLeftColor: "#8b5cf6", borderLeftWidth: 4 }]}>
            <Text style={[styles.sectionTitle, { color: "#a78bfa" }]}>
              உள்ளூர் கணக்கீடு (Local Traditional Math)
            </Text>
            
            <View style={styles.timeRow}>
              <View style={styles.timeBadge}>
                <Text style={styles.timeVal}>{localResults.months}</Text>
                <Text style={styles.timeLabel}>மாதங்கள்</Text>
              </View>
              <View style={styles.timeBadge}>
                <Text style={styles.timeVal}>{localResults.days}</Text>
                <Text style={styles.timeLabel}>நாட்கள்</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.resRow}>
              <Text style={styles.resLabel}>மாத வட்டி:</Text>
              <Text style={styles.resVal}>₹{localResults.interestPerMonth}</Text>
            </View>
            <View style={styles.resRow}>
              <Text style={styles.resLabel}>மொத்த வட்டி:</Text>
              <Text style={[styles.resVal, { color: "#a78bfa" }]}>₹{localResults.totalInterest}</Text>
            </View>
            <View style={[styles.resRow, { marginTop: 6 }]}>
              <Text style={styles.resLabelBold}>மொத்த தொகை (அசல்+வட்டி):</Text>
              <Text style={styles.resValBold}>₹{localResults.totalAmount}</Text>
            </View>

            <TouchableOpacity style={styles.serverBtn} onPress={checkWithServer} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color="#0f172a" />
              ) : (
                <Text style={styles.serverBtnText}>சர்வர் கணக்கீட்டுடன் சரிபார் 🔄</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Server Double Check results */}
        {serverResults && (
          <View style={[styles.sectionCard, { borderLeftColor: "#10b981", borderLeftWidth: 4 }]}>
            <Text style={[styles.sectionTitle, { color: "#34d399" }]}>
              சர்வர் கணக்கீடு (Backend Response)
            </Text>

            <View style={styles.resRow}>
              <Text style={styles.resLabel}>கணக்கிடப்பட்ட மாதங்கள்:</Text>
              <Text style={styles.resVal}>{serverResults.monthsCalculated} மாதங்கள்</Text>
            </View>
            <View style={styles.resRow}>
              <Text style={styles.resLabel}>மாத வட்டி:</Text>
              <Text style={styles.resVal}>₹{serverResults.interestPerMonth}</Text>
            </View>
            <View style={styles.resRow}>
              <Text style={styles.resLabel}>மொத்த வட்டி:</Text>
              <Text style={[styles.resVal, { color: "#34d399" }]}>₹{serverResults.totalInterest}</Text>
            </View>
            <View style={[styles.resRow, { marginTop: 6 }]}>
              <Text style={styles.resLabelBold}>மொத்த தொகை:</Text>
              <Text style={[styles.resValBold, { color: "#34d399" }]}>₹{serverResults.totalAmountToPay}</Text>
            </View>
            <Text style={styles.serverAlertText}>
              💡 குறிப்பு: ஸ்ப்ரிங் பூட் சர்வர் நாட்களைக் கணக்கிட்டு 30-ஆல் வகுத்து மேல்நோக்கி ரவுண்ட் (Ceiling) செய்கிறது. உதாரணமாக, 31 நாட்கள் என்பது 2 மாதங்களாகக் கணக்கிடப்படும்.
            </Text>
          </View>
        )}
      </ScrollView>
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
  timeRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 6,
  },
  timeBadge: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  timeVal: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#a78bfa",
  },
  timeLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#334155",
    marginVertical: 14,
  },
  resRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  resLabel: {
    fontSize: 13,
    color: "#cbd5e1",
  },
  resVal: {
    fontSize: 14,
    fontWeight: "600",
    color: "#f8fafc",
  },
  resLabelBold: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  resValBold: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#a78bfa",
  },
  serverBtn: {
    backgroundColor: "#8b5cf6",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 18,
  },
  serverBtnText: {
    color: "#0f172a",
    fontSize: 13,
    fontWeight: "bold",
  },
  serverAlertText: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 12,
    lineHeight: 16,
    fontStyle: "italic",
  },
});
