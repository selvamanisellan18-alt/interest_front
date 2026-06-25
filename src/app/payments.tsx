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
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import api, { getApiUrl } from "../utils/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { documentDirectory, downloadAsync } from "expo-file-system/legacy";
import { shareAsync, isAvailableAsync } from "expo-sharing";

interface Customer {
  id: number;
  name: string;
  phone: string;
  village: string;
}

interface Loan {
  id: number;
  loanNumber: string;
  principalAmount: number;
  interestRatePaisa: number;
  startDate: string;
  status: string;
}

export default function PaymentsScreen() {
  const router = useRouter();

  // Selection state
  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [searching, setSearching] = useState(false);

  const [loans, setLoans] = useState<Loan[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [loadingLoans, setLoadingLoans] = useState(false);

  // Form state
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [principalPaid, setPrincipalPaid] = useState("");
  const [interestPaid, setInterestPaid] = useState("");
  const [paymentType, setPaymentType] = useState<"INTEREST_ONLY" | "PRINCIPAL_ONLY" | "BOTH">("INTEREST_ONLY");
  const [remarks, setRemarks] = useState("");
  const [recording, setRecording] = useState(false);
  const [generatingReceipt, setGeneratingReceipt] = useState(false);

  const searchCustomers = React.useCallback(async () => {
    if (customerSearch.trim() === "") return;
    setSearching(true);
    try {
      const res = await api.get("/api/customers", {
        params: { page: 0, size: 10, search: customerSearch.trim() },
      });
      if (res.data && res.data.content) {
        setCustomers(res.data.content);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  }, [customerSearch]);

  const loadLoans = React.useCallback(async (customerId: number) => {
    setLoadingLoans(true);
    try {
      const res = await api.get(`/api/loans/customer/${customerId}`);
      // Filter for ACTIVE loans first
      const activeLoans = res.data.filter((l: Loan) => l.status === "ACTIVE");
      setLoans(activeLoans);
      if (activeLoans.length > 0) {
        setSelectedLoan(activeLoans[0]);
      } else {
        setSelectedLoan(null);
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "கடன்களை ஏற்ற முடியவில்லை.");
    } finally {
      setLoadingLoans(false);
    }
  }, []);

  useEffect(() => {
    if (customerSearch.trim() === "") {
      return;
    }
    const delayDebounce = setTimeout(() => {
      searchCustomers();
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [customerSearch, searchCustomers]);

  const handleSelectCustomer = (c: Customer) => {
    setSelectedCustomer(c);
    setCustomerSearch("");
    setCustomers([]);
    loadLoans(c.id);
  };

  const handleRecordPayment = async () => {
    if (!selectedLoan) {
      Alert.alert("கவனிக்கவும்", "ஒரு கடனைத் தேர்ந்தெடுக்கவும் மாமே!");
      return;
    }

    const pPaid = principalPaid ? parseFloat(principalPaid) : 0.0;
    const iPaid = interestPaid ? parseFloat(interestPaid) : 0.0;

    if (pPaid <= 0 && iPaid <= 0) {
      Alert.alert("கவனிக்கவும்", "அசல் அல்லது வட்டி தொகையை உள்ளிடவும்!");
      return;
    }

    setRecording(true);
    try {
      // Endpoint: POST /api/payments
      const payload = {
        loanId: selectedLoan.id,
        paymentDate: paymentDate,
        principalPaid: pPaid,
        interestPaid: iPaid,
        paymentType: paymentType,
        remarks: remarks.trim(),
      };

      await api.post("/api/payments", payload);
      
      Alert.alert(
        "வெற்றி",
        "வட்டி வசூல் வெற்றிகரமாகப் பதியப்பட்டது! 🎉 பில் தயார் செய்யலாமா?",
        [
          { 
            text: "வேண்டாம்", 
            onPress: () => router.replace("/dashboard" as any) 
          },
          { 
            text: "பில் காட்டு (Get PDF)", 
            onPress: () => handleGenerateReceipt(selectedLoan.id) 
          }
        ]
      );
    } catch (err) {
      console.error(err);
      Alert.alert("தோல்வி", "வசூல் விவரத்தைப் பதிய முடியவில்லை.");
    } finally {
      setRecording(false);
    }
  };

  const handleGenerateReceipt = async (loanId: number) => {
    setGeneratingReceipt(true);
    try {
      const baseUrl = await getApiUrl();

      if (Platform.OS === "web") {
        // Web flow: Download via standard anchor tag
        const res = await api.get(`/api/receipts/generate/${loanId}`, {
          responseType: "blob",
        });
        const blob = new Blob([res.data], { type: "application/pdf" });
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.setAttribute("download", `Sellan_Finance_Receipt_LN_${loanId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(blobUrl);
        Alert.alert("வெற்றி", "PDF பில் டவுன்லோடு செய்யப்பட்டது!");
        router.replace("/dashboard" as any);
      } else {
        const token = await AsyncStorage.getItem("userToken");
        const localUri = `${documentDirectory}receipt_LN_${loanId}.pdf`;

        const downloadResult = await downloadAsync(
          `${baseUrl}/api/receipts/generate/${loanId}`,
          localUri,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (downloadResult.status === 200) {
          if (await isAvailableAsync()) {
            await shareAsync(downloadResult.uri, {
              mimeType: "application/pdf",
              dialogTitle: "Sellan Finance PDF Receipt",
            });
            router.replace("/dashboard" as any);
          } else {
            Alert.alert("தோல்வி", "இந்த போனில் ஷேரிங் ஆப்ஷன் இல்லை.");
          }
        } else {
          Alert.alert("தோல்வி", "பில் டவுன்லோடு தோல்வியடைந்தது.");
        }
      }
    } catch (error) {
      console.error("PDF Generate Error:", error);
      Alert.alert("தோல்வி", "PDF ரசீதை உருவாக்க முடியவில்லை.");
    } finally {
      setGeneratingReceipt(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>◀️ Back</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>வட்டி வசூல் (Payments)</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Step 1: Select Customer */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>1. கஸ்டமர் தேர்வு</Text>
          {selectedCustomer ? (
            <View style={styles.selectedCustomerCard}>
              <View style={styles.selectedLeft}>
                <Text style={styles.selectedName}>{selectedCustomer.name}</Text>
                <Text style={styles.selectedPhone}>
                  📞 {selectedCustomer.phone} | 📍 {selectedCustomer.village}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.changeBtn}
                onPress={() => {
                  setSelectedCustomer(null);
                  setSelectedLoan(null);
                  setLoans([]);
                }}
              >
                <Text style={styles.changeBtnText}>மாற்று</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <TextInput
                style={styles.searchInput}
                placeholder="பெயர் அல்லது போன் கொண்டு தேடவும்..."
                placeholderTextColor="#64748b"
                onChangeText={(text) => {
                  setCustomerSearch(text);
                  if (text.trim() === "") {
                    setCustomers([]);
                  }
                }}
              />
              {searching && (
                <ActivityIndicator size="small" color="#10b981" style={{ marginVertical: 8 }} />
              )}
              {customers.length > 0 && (
                <View style={styles.dropdownContainer}>
                  {customers.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={styles.dropdownItem}
                      onPress={() => handleSelectCustomer(c)}
                    >
                      <Text style={styles.dropdownName}>{c.name}</Text>
                      <Text style={styles.dropdownInfo}>
                        📞 {c.phone} | 📍 {c.village}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        {/* Step 2: Select Loan */}
        {selectedCustomer && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>2. லோன் தேர்வு (Active Loans)</Text>
            {loadingLoans ? (
              <ActivityIndicator size="small" color="#10b981" />
            ) : loans.length === 0 ? (
              <Text style={styles.noLoansText}>இவருக்கு நடப்பில் லோன் எதுவும் இல்லை.</Text>
            ) : (
              <View style={styles.loanSelectorGrid}>
                {loans.map((l) => {
                  const isSelected = selectedLoan?.id === l.id;
                  return (
                    <TouchableOpacity
                      key={l.id}
                      style={[
                        styles.loanBtn,
                        isSelected && styles.loanBtnSelected,
                      ]}
                      onPress={() => setSelectedLoan(l)}
                    >
                      <Text
                        style={[
                          styles.loanBtnText,
                          isSelected && styles.loanBtnTextSelected,
                        ]}
                      >
                        {l.loanNumber}
                      </Text>
                      <Text
                        style={[
                          styles.loanBtnSub,
                          isSelected && styles.loanBtnSubSelected,
                        ]}
                      >
                        அசல்: ₹{l.principalAmount} | {l.interestRatePaisa} பைசா
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Step 3: Record Payment Form */}
        <View style={[styles.sectionCard, !selectedLoan && styles.disabledCard]}>
          <Text style={styles.sectionTitle}>3. வசூல் விவரம்</Text>

          {/* Payment Type Selection */}
          <Text style={styles.label}>வசூல் முறை (Payment Type) *</Text>
          <View style={styles.typeSelectorRow}>
            {(["INTEREST_ONLY", "PRINCIPAL_ONLY", "BOTH"] as const).map((t) => {
              const isActive = paymentType === t;
              let label = "வட்டி மட்டும்";
              if (t === "PRINCIPAL_ONLY") label = "அசல் மட்டும்";
              if (t === "BOTH") label = "இரண்டும்";
              return (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeBtn,
                    isActive && styles.typeBtnActive,
                  ]}
                  onPress={() => setPaymentType(t)}
                  disabled={!selectedLoan}
                >
                  <Text
                    style={[
                      styles.typeBtnText,
                      isActive && styles.typeBtnTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Principal Paid Input */}
          {(paymentType === "PRINCIPAL_ONLY" || paymentType === "BOTH") && (
            <>
              <Text style={styles.label}>அசல் தொகை கழிவு (Principal Paid - ₹) *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: 5000"
                placeholderTextColor="#64748b"
                value={principalPaid}
                onChangeText={setPrincipalPaid}
                keyboardType="numeric"
                editable={!!selectedLoan}
              />
            </>
          )}

          {/* Interest Paid Input */}
          {(paymentType === "INTEREST_ONLY" || paymentType === "BOTH") && (
            <>
              <Text style={styles.label}>வட்டி கட்டியது (Interest Paid - ₹) *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: 750"
                placeholderTextColor="#64748b"
                value={interestPaid}
                onChangeText={setInterestPaid}
                keyboardType="numeric"
                editable={!!selectedLoan}
              />
            </>
          )}

          <Text style={styles.label}>வசூலான தேதி (Payment Date - YYYY-MM-DD) *</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
            value={paymentDate}
            onChangeText={setPaymentDate}
            editable={!!selectedLoan}
          />

          <Text style={styles.label}>குறிப்புகள் (Remarks)</Text>
          <TextInput
            style={[styles.input, { height: 80 }]}
            placeholder="Ex: ஜூன் மாத வட்டி..."
            placeholderTextColor="#64748b"
            value={remarks}
            onChangeText={setRemarks}
            multiline
            editable={!!selectedLoan}
          />

          <TouchableOpacity
            style={[styles.submitBtn, !selectedLoan && styles.disabledSubmitBtn]}
            onPress={handleRecordPayment}
            disabled={!selectedLoan || recording || generatingReceipt}
          >
            {recording ? (
              <ActivityIndicator size="small" color="#0f172a" />
            ) : (
              <Text style={styles.submitBtnText}>வரவு வை (SAVE PAYMENT)</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* PDF loading overlay */}
      {generatingReceipt && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.loadingOverlayText}>பில் ஜெனரேட் ஆகிறது மாமே...</Text>
        </View>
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
  disabledCard: {
    opacity: 0.5,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#cbd5e1",
    marginBottom: 14,
  },
  selectedCustomerCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0f172a",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#10b981",
  },
  selectedLeft: {
    flex: 1,
  },
  selectedName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  selectedPhone: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
  },
  changeBtn: {
    backgroundColor: "#ef444430",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  changeBtnText: {
    color: "#f87171",
    fontSize: 12,
    fontWeight: "600",
  },
  searchInput: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 10,
    padding: 12,
    color: "#f8fafc",
    fontSize: 14,
  },
  dropdownContainer: {
    backgroundColor: "#0f172a",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    marginTop: 8,
    overflow: "hidden",
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderColor: "#1e293b",
  },
  dropdownName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  dropdownInfo: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  noLoansText: {
    color: "#94a3b8",
    fontSize: 13,
    fontStyle: "italic",
    padding: 8,
  },
  loanSelectorGrid: {
    gap: 10,
  },
  loanBtn: {
    backgroundColor: "#0f172a",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  loanBtnSelected: {
    borderColor: "#10b981",
    backgroundColor: "#10b98115",
  },
  loanBtnText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#cbd5e1",
  },
  loanBtnTextSelected: {
    color: "#10b981",
  },
  loanBtnSub: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 4,
  },
  loanBtnSubSelected: {
    color: "#34d399",
  },
  label: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 14,
  },
  typeSelectorRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 6,
  },
  typeBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  typeBtnActive: {
    backgroundColor: "#10b98120",
    borderColor: "#10b981",
  },
  typeBtnText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#34d399",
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
  submitBtn: {
    backgroundColor: "#10b981",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
    shadowColor: "#10b981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledSubmitBtn: {
    backgroundColor: "#334155",
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnText: {
    color: "#0f172a",
    fontSize: 15,
    fontWeight: "bold",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingOverlayText: {
    color: "#34d399",
    fontSize: 14,
    fontWeight: "bold",
  },
});
