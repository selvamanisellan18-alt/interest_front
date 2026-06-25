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

interface Customer {
  id: number;
  customerCode: string;
  name: string;
  phone: string;
  village: string;
}

export default function LoansScreen() {
  const router = useRouter();
  
  // Search & Selector State
  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [searching, setSearching] = useState(false);

  // Form State
  const [principalAmount, setPrincipalAmount] = useState("");
  const [interestRatePaisa, setInterestRatePaisa] = useState("1.50"); // default rate
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]); // default to today
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const searchCustomers = React.useCallback(async () => {
    if (customerSearch.trim() === "") return;
    setSearching(true);
    try {
      const res = await api.get("/api/customers", {
        params: {
          page: 0,
          size: 10,
          search: customerSearch.trim(),
        },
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

  useEffect(() => {
    if (customerSearch.trim() === "") {
      return;
    }

    const delayDebounce = setTimeout(() => {
      searchCustomers();
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [customerSearch, searchCustomers]);

  const handleCreateLoan = async () => {
    if (!selectedCustomer) {
      Alert.alert("கவனிக்கவும்", "கடன் கொடுப்பதற்கு கஸ்டமரை தேர்ந்தெடுக்கவும்!");
      return;
    }
    if (!principalAmount || isNaN(Number(principalAmount)) || Number(principalAmount) <= 0) {
      Alert.alert("கவனிக்கவும்", "அசல் தொகையை சரியாக உள்ளிடவும்!");
      return;
    }
    if (!interestRatePaisa || isNaN(Number(interestRatePaisa))) {
      Alert.alert("கவனிக்கவும்", "வட்டி பைசாவை சரியாக உள்ளிடவும்!");
      return;
    }
    if (!startDate) {
      Alert.alert("கவனிக்கவும்", "தொடக்க தேதியை உள்ளிடவும்!");
      return;
    }

    setSubmitting(true);
    try {
      // Endpoint: POST /api/loans
      const payload = {
        customerId: selectedCustomer.id,
        principalAmount: parseFloat(principalAmount),
        interestRatePaisa: parseFloat(interestRatePaisa),
        startDate: startDate,
        expectedEndDate: expectedEndDate || null,
        documentNumber: documentNumber.trim(),
        remarks: remarks.trim(),
      };

      await api.post("/api/loans", payload);
      
      Alert.alert("வெற்றி", "புதிய கடன் வெற்றிகரமாக வழங்கப்பட்டது! 📝");
      router.replace("/dashboard" as any);
    } catch (error) {
      console.error("Create Loan Error:", error);
      Alert.alert("தோல்வி", "கடனை உருவாக்க முடியவில்லை. தகவல்களை சரிபார்க்கவும்.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>◀️ Back</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>புதிய கடன் (New Loan)</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Step 1: Select Customer */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>1. கஸ்டமரை தேர்ந்தெடு (Select Customer)</Text>
          
          {selectedCustomer ? (
            <View style={styles.selectedCustomerCard}>
              <View style={styles.selectedLeft}>
                <Text style={styles.selectedName}>{selectedCustomer.name}</Text>
                <Text style={styles.selectedPhone}>📞 {selectedCustomer.phone} | 📍 {selectedCustomer.village}</Text>
              </View>
              <TouchableOpacity
                style={styles.changeBtn}
                onPress={() => setSelectedCustomer(null)}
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
                <ActivityIndicator size="small" color="#f59e0b" style={{ marginVertical: 8 }} />
              )}
              {customers.length > 0 && (
                <View style={styles.dropdownContainer}>
                  {customers.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={styles.dropdownItem}
                      onPress={() => {
                        setSelectedCustomer(c);
                        setCustomerSearch("");
                        setCustomers([]);
                      }}
                    >
                      <Text style={styles.dropdownName}>{c.name}</Text>
                      <Text style={styles.dropdownInfo}>📞 {c.phone} | 📍 {c.village}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        {/* Step 2: Loan Details Form */}
        <View style={[styles.sectionCard, !selectedCustomer && styles.disabledCard]}>
          <Text style={styles.sectionTitle}>2. கடன் விவரங்கள் (Loan Details)</Text>
          
          <Text style={styles.label}>அசல் தொகை (Principal Amount - ₹) *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: 50000"
            placeholderTextColor="#64748b"
            value={principalAmount}
            onChangeText={setPrincipalAmount}
            keyboardType="numeric"
            editable={!!selectedCustomer}
          />

          <Text style={styles.label}>வட்டி விகிதம் (Interest Paisa - 100 ரூபாய்க்கு) *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: 1.50"
            placeholderTextColor="#64748b"
            value={interestRatePaisa}
            onChangeText={setInterestRatePaisa}
            keyboardType="numeric"
            editable={!!selectedCustomer}
          />

          <Text style={styles.label}>பணம் கொடுத்த தேதி (Start Date - YYYY-MM-DD) *</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
            value={startDate}
            onChangeText={setStartDate}
            editable={!!selectedCustomer}
          />

          <Text style={styles.label}>முடியும் தேதி (Expected End Date - YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
            value={expectedEndDate}
            onChangeText={setExpectedEndDate}
            editable={!!selectedCustomer}
          />

          <Text style={styles.label}>பத்திரம் / செக் நம்பர் (Document Number)</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: BOND-458 / CHQ-1002"
            placeholderTextColor="#64748b"
            value={documentNumber}
            onChangeText={setDocumentNumber}
            editable={!!selectedCustomer}
          />

          <Text style={styles.label}>குறிப்புகள் (Remarks)</Text>
          <TextInput
            style={[styles.input, { height: 80 }]}
            placeholder="குறிப்புகள் ஏதேனும் இருப்பின்..."
            placeholderTextColor="#64748b"
            value={remarks}
            onChangeText={setRemarks}
            multiline
            editable={!!selectedCustomer}
          />

          <TouchableOpacity
            style={[styles.submitBtn, !selectedCustomer && styles.disabledSubmitBtn]}
            onPress={handleCreateLoan}
            disabled={!selectedCustomer || submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#0f172a" />
            ) : (
              <Text style={styles.submitBtnText}>கடன் வழங்கு (CONFIRM LOAN)</Text>
            )}
          </TouchableOpacity>
        </View>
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
    borderColor: "#f59e0b",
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
  submitBtn: {
    backgroundColor: "#f59e0b",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
    shadowColor: "#f59e0b",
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
});
