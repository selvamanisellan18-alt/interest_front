import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import api, { getApiUrl } from "../utils/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { documentDirectory, downloadAsync } from "expo-file-system/legacy";
import { shareAsync, isAvailableAsync } from "expo-sharing";

interface Loan {
  id: number;
  loanNumber: string;
  principalAmount: number;
  interestRatePaisa: number;
  startDate: string;
  status: string;
  documentNumber?: string;
}

interface Customer {
  id: number;
  customerCode: string;
  name: string;
  fatherName: string;
  phone: string;
  aadharNumber: string;
  address: string;
  village: string;
  status: string;
}

export default function CustomersScreen() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerLoans, setCustomerLoans] = useState<Loan[]>([]);
  const [loadingLoans, setLoadingLoans] = useState(false);
  
  // Registration Form State
  const [showRegModal, setShowRegModal] = useState(false);
  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [phone, setPhone] = useState("");
  const [aadharNumber, setAadharNumber] = useState("");
  const [address, setAddress] = useState("");
  const [village, setVillage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Expanded loan details & close state
  const [expandedLoanId, setExpandedLoanId] = useState<number | null>(null);
  const [expandedPayments, setExpandedPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [closingLoanId, setClosingLoanId] = useState<number | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<number | null>(null);

  const handleCloseLoan = async (loanId: number) => {
    Alert.alert(
      "லோனை முடி (Close)",
      "நிச்சயமாக இந்த லோனை க்ளோஸ் செய்ய வேண்டுமா மாமே?",
      [
        { text: "இல்லை", style: "cancel" },
        {
          text: "ஆம்",
          style: "destructive",
          onPress: async () => {
            setClosingLoanId(loanId);
            try {
              await api.put(`/api/loans/${loanId}/close`);
              Alert.alert("வெற்றி", "லோன் வெற்றிகரமாக க்ளோஸ் செய்யப்பட்டது! 🔒");
              if (selectedCustomer) {
                fetchCustomerLoans(selectedCustomer.id);
              }
            } catch (err) {
              console.error("Close Loan Error:", err);
              Alert.alert("தோல்வி", "லோனை க்ளோஸ் செய்ய முடியவில்லை.");
            } finally {
              setClosingLoanId(null);
            }
          }
        }
      ]
    );
  };

  const toggleLoanPayments = async (loanId: number) => {
    if (expandedLoanId === loanId) {
      setExpandedLoanId(null);
      setExpandedPayments([]);
      return;
    }

    setExpandedLoanId(loanId);
    setLoadingPayments(true);
    try {
      const res = await api.get(`/api/payments/loan/${loanId}`);
      if (res.data) {
        setExpandedPayments(res.data);
      }
    } catch (err) {
      console.error("Fetch loan payments error:", err);
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleDownloadReceipt = async (loanId: number) => {
    setDownloadingReceiptId(loanId);
    try {
      const baseUrl = await getApiUrl();

      if (Platform.OS === "web") {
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
      setDownloadingReceiptId(null);
    }
  };

  const fetchCustomers = React.useCallback(async () => {
    Promise.resolve().then(() => setLoading(true));
    try {
      // Endpoint: GET /api/customers?page=0&size=50&search={search}
      const response = await api.get("/api/customers", {
        params: {
          page: 0,
          size: 50,
          search: search.trim(),
        },
      });
      if (response.data && response.data.content) {
        setCustomers(response.data.content);
      }
    } catch (error) {
      console.error("Fetch Customers Error:", error);
    } finally {
      setLoading(false);
    }
  }, [search]);

  const fetchCustomerLoans = React.useCallback(async (customerId: number) => {
    setLoadingLoans(true);
    try {
      // Endpoint: GET /api/loans/customer/{customerId}
      const response = await api.get(`/api/loans/customer/${customerId}`);
      if (response.data) {
        setCustomerLoans(response.data);
      }
    } catch (error) {
      console.error("Fetch Loans Error:", error);
    } finally {
      setLoadingLoans(false);
    }
  }, []);

  const handleSelectCustomer = React.useCallback((customer: Customer) => {
    setSelectedCustomer(customer);
    fetchCustomerLoans(customer.id);
  }, [fetchCustomerLoans]);

  const handleRegister = async () => {
    if (!name || !phone || !village) {
      Alert.alert("கவனிக்கவும்", "பெயர், போன் மற்றும் ஊர் விவரங்கள் கட்டாயம் தேவை மாமே!");
      return;
    }

    setSubmitting(true);
    try {
      // Endpoint: POST /api/customers
      await api.post("/api/customers", {
        name,
        fatherName,
        phone,
        aadharNumber,
        address,
        village,
      });

      Alert.alert("வெற்றி", "புது கஸ்டமர் வெற்றிகரமாக சேர்க்கப்பட்டார்! 🎉");
      setShowRegModal(false);
      
      // Reset form
      setName("");
      setFatherName("");
      setPhone("");
      setAadharNumber("");
      setAddress("");
      setVillage("");
      
      // Refresh list
      fetchCustomers();
    } catch (error) {
      console.error("Register Customer Error:", error);
      Alert.alert("தோல்வி", "வாடிக்கையாளரை சேர்க்க முடியவில்லை.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCustomers]);

  const renderCustomerItem = ({ item }: { item: Customer }) => (
    <TouchableOpacity
      style={styles.customerCard}
      onPress={() => handleSelectCustomer(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.customerName}>{item.name}</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: item.status === "ACTIVE" ? "#05966930" : "#ef444430" },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: item.status === "ACTIVE" ? "#34d399" : "#f87171" },
            ]}
          >
            {item.status}
          </Text>
        </View>
      </View>
      
      <Text style={styles.customerCode}>{item.customerCode}</Text>
      
      <View style={styles.cardFooter}>
        <Text style={styles.cardFooterText}>📞 {item.phone}</Text>
        <Text style={styles.cardFooterText}>📍 {item.village}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>◀️ Dashboard</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>கஸ்டமர்கள்</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowRegModal(true)}>
          <Text style={styles.addBtnText}>+ சேர்க்க</Text>
        </TouchableOpacity>
      </View>

      {/* Search Box */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="பெயர் அல்லது போன் நம்பர் கொண்டு தேடு..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#f59e0b" />
        </View>
      ) : (
        <FlatList
          data={customers}
          renderItem={renderCustomerItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <Text style={styles.emptyText}>வாடிக்கையாளர்கள் யாரும் இல்லை மாமே!</Text>
          }
        />
      )}

      {/* Customer Details Sheet (Modal) */}
      <Modal visible={selectedCustomer !== null} animationType="slide" transparent>
        <View style={styles.sheetOverlay}>
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{selectedCustomer?.name}</Text>
              <TouchableOpacity
                style={styles.sheetCloseBtn}
                onPress={() => setSelectedCustomer(null)}
              >
                <Text style={styles.sheetCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.sheetScroll}>
              <View style={styles.detailsGroup}>
                <Text style={styles.detailsLabel}>வாடிக்கையாளர் குறியீடு (Code)</Text>
                <Text style={styles.detailsVal}>{selectedCustomer?.customerCode}</Text>

                <Text style={styles.detailsLabel}>தகப்பனார் பெயர் ({"Father's Name"})</Text>
                <Text style={styles.detailsVal}>{selectedCustomer?.fatherName || "-"}</Text>

                <Text style={styles.detailsLabel}>தொலைபேசி எண் (Phone)</Text>
                <Text style={styles.detailsVal}>📞 {selectedCustomer?.phone}</Text>

                <Text style={styles.detailsLabel}>ஆதார் எண் (Aadhar)</Text>
                <Text style={styles.detailsVal}>💳 {selectedCustomer?.aadharNumber || "-"}</Text>

                <Text style={styles.detailsLabel}>முகவரி (Address)</Text>
                <Text style={styles.detailsVal}>{selectedCustomer?.address || "-"}</Text>

                <Text style={styles.detailsLabel}>ஊர் (Village)</Text>
                <Text style={styles.detailsVal}>📍 {selectedCustomer?.village}</Text>
              </View>

              <View style={styles.loansSection}>
                <Text style={styles.loansTitle}>கடன் விவரங்கள் (Loans)</Text>
                
                {loadingLoans ? (
                  <ActivityIndicator size="small" color="#f59e0b" style={{ margin: 20 }} />
                ) : customerLoans.length === 0 ? (
                  <Text style={styles.noLoansText}>இவருக்கு இதுவரை கடன்கள் ஏதும் தரப்படவில்லை.</Text>
                ) : (
                  customerLoans.map((loan) => {
                    const isExpanded = expandedLoanId === loan.id;
                    return (
                      <View key={loan.id} style={styles.loanMiniCard}>
                        <View style={styles.loanHeader}>
                          <Text style={styles.loanNumber}>{loan.loanNumber}</Text>
                          <Text
                            style={[
                              styles.loanStatus,
                              { color: loan.status === "ACTIVE" ? "#34d399" : "#94a3b8" },
                            ]}
                          >
                            {loan.status}
                          </Text>
                        </View>
                        <Text style={styles.loanDetailRow}>
                          அசல்: <Text style={styles.loanBoldVal}>₹{loan.principalAmount}</Text>
                        </Text>
                        <Text style={styles.loanDetailRow}>
                          வட்டி: <Text style={styles.loanBoldVal}>{loan.interestRatePaisa} பைசா</Text>
                        </Text>
                        <Text style={styles.loanDetailRow}>
                          வழங்கிய தேதி: <Text style={styles.loanBoldVal}>{loan.startDate}</Text>
                        </Text>

                        {/* Action buttons row */}
                        <View style={styles.loanActionRow}>
                          <TouchableOpacity
                            style={[styles.miniActionBtn, styles.paymentsBtn]}
                            onPress={() => toggleLoanPayments(loan.id)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.miniActionText}>
                              {isExpanded ? "🔽 வசூல் மூடு" : "💵 வசூல் பட்டியல்"}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.miniActionBtn, styles.receiptBtn]}
                            onPress={() => handleDownloadReceipt(loan.id)}
                            disabled={downloadingReceiptId === loan.id}
                            activeOpacity={0.7}
                          >
                            {downloadingReceiptId === loan.id ? (
                              <ActivityIndicator size="small" color="#0f172a" />
                            ) : (
                              <Text style={styles.miniActionText}>📄 பில் PDF</Text>
                            )}
                          </TouchableOpacity>

                          {loan.status === "ACTIVE" && (
                            <TouchableOpacity
                              style={[styles.miniActionBtn, styles.closeBtn]}
                              onPress={() => handleCloseLoan(loan.id)}
                              disabled={closingLoanId === loan.id}
                              activeOpacity={0.7}
                            >
                              {closingLoanId === loan.id ? (
                                <ActivityIndicator size="small" color="#fff" />
                              ) : (
                                <Text style={[styles.miniActionText, { color: "#fff" }]}>🔒 லோனை முடி</Text>
                              )}
                            </TouchableOpacity>
                          )}
                        </View>

                        {/* Expanded Payment History Section */}
                        {isExpanded && (
                          <View style={styles.expandedPaymentsBox}>
                            <Text style={styles.expandedPaymentsTitle}>வசூல் வரலாறு (Payments History)</Text>
                            {loadingPayments ? (
                              <ActivityIndicator size="small" color="#f59e0b" style={{ marginVertical: 10 }} />
                            ) : expandedPayments.length === 0 ? (
                              <Text style={styles.noPaymentsText}>இந்த கடனுக்கு இன்னும் தொகைகள் ஏதும் வசூலாகவில்லை.</Text>
                            ) : (
                              expandedPayments.map((p: any) => (
                                <View key={p.id} style={styles.paymentMiniRow}>
                                  <View style={styles.paymentMiniHeader}>
                                    <Text style={styles.paymentMiniDate}>📅 {p.paymentDate}</Text>
                                    <Text style={styles.paymentMiniType}>{p.paymentType}</Text>
                                  </View>
                                  <Text style={styles.paymentMiniDetails}>
                                    கட்டிய அசல்: <Text style={styles.paymentMiniVal}>₹{p.principalPaid || 0}</Text> | 
                                    கட்டிய வட்டி: <Text style={styles.paymentMiniVal}>₹{p.interestPaid || 0}</Text>
                                  </Text>
                                  {p.remarks ? (
                                    <Text style={styles.paymentMiniRemarks}>குறிப்பு: {p.remarks}</Text>
                                  ) : null}
                                </View>
                              ))
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Customer Registration Form Modal */}
      <Modal visible={showRegModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ width: "100%", maxWidth: 450 }}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>புது கஸ்டமர் சேர்க்கை</Text>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setShowRegModal(false)}
                >
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.formScroll}>
                <Text style={styles.label}>பெயர் (Name) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="பெயரை உள்ளிடவும்"
                  placeholderTextColor="#64748b"
                  value={name}
                  onChangeText={setName}
                />

                <Text style={styles.label}>தகப்பனார் பெயர் ({"Father's Name"})</Text>
                <TextInput
                  style={styles.input}
                  placeholder="தந்தை பெயரை உள்ளிடவும்"
                  placeholderTextColor="#64748b"
                  value={fatherName}
                  onChangeText={setFatherName}
                />

                <Text style={styles.label}>தொலைபேசி எண் (Phone Number) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 9876543210"
                  placeholderTextColor="#64748b"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />

                <Text style={styles.label}>ஆதார் எண் (Aadhar Number)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="12 இலக்க ஆதார் எண்"
                  placeholderTextColor="#64748b"
                  value={aadharNumber}
                  onChangeText={setAadharNumber}
                  keyboardType="numeric"
                />

                <Text style={styles.label}>ஊர் (Village) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="எந்த ஊரு?"
                  placeholderTextColor="#64748b"
                  value={village}
                  onChangeText={setVillage}
                />

                <Text style={styles.label}>முகவரி (Full Address)</Text>
                <TextInput
                  style={[styles.input, { height: 80 }]}
                  placeholder="முழு முகவரியை உள்ளிடவும்"
                  placeholderTextColor="#64748b"
                  value={address}
                  onChangeText={setAddress}
                  multiline
                />

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleRegister}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#0f172a" />
                  ) : (
                    <Text style={styles.submitBtnText}>சேமி (SAVE)</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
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
  addButton: {
    backgroundColor: "#f59e0b",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  addBtnText: {
    color: "#0f172a",
    fontSize: 12,
    fontWeight: "bold",
  },
  searchContainer: {
    padding: 16,
  },
  searchInput: {
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 12,
    color: "#f8fafc",
    fontSize: 15,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContainer: {
    padding: 16,
    gap: 12,
  },
  customerCard: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  customerName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  statusBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  customerCode: {
    fontSize: 11,
    color: "#f59e0b",
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#334155",
    paddingTop: 10,
    marginTop: 4,
  },
  cardFooterText: {
    fontSize: 13,
    color: "#94a3b8",
  },
  emptyText: {
    color: "#94a3b8",
    textAlign: "center",
    marginTop: 40,
    fontSize: 14,
  },
  // Sheet Detail Styles
  sheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "flex-end",
  },
  sheetContent: {
    backgroundColor: "#1e293b",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
    borderTopWidth: 1,
    borderColor: "#475569",
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderColor: "#334155",
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  sheetCloseBtn: {
    backgroundColor: "#334155",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  sheetCloseText: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "bold",
  },
  sheetScroll: {
    padding: 20,
  },
  detailsGroup: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 20,
  },
  detailsLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 10,
  },
  detailsVal: {
    fontSize: 15,
    color: "#f8fafc",
    marginTop: 2,
    fontWeight: "500",
  },
  loansSection: {
    marginTop: 10,
  },
  loansTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#cbd5e1",
    marginBottom: 12,
  },
  noLoansText: {
    color: "#94a3b8",
    fontSize: 13,
    fontStyle: "italic",
  },
  loanMiniCard: {
    backgroundColor: "#0f172a",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 10,
  },
  loanHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  loanNumber: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#f59e0b",
  },
  loanStatus: {
    fontSize: 11,
    fontWeight: "bold",
  },
  loanDetailRow: {
    fontSize: 12,
    color: "#cbd5e1",
    marginTop: 2,
  },
  loanBoldVal: {
    color: "#f8fafc",
    fontWeight: "600",
  },
  // Modal Registration Form Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#1e293b",
    borderRadius: 20,
    width: "100%",
    borderWidth: 1,
    borderColor: "#334155",
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderColor: "#334155",
    backgroundColor: "#0f172a",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalCloseText: {
    color: "#94a3b8",
    fontSize: 18,
  },
  formScroll: {
    padding: 16,
  },
  label: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    padding: 10,
    color: "#f8fafc",
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: "#f59e0b",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 24,
    marginBottom: 10,
  },
  submitBtnText: {
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "bold",
  },
  loanActionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderColor: "#1e293b",
    paddingTop: 10,
  },
  miniActionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 32,
  },
  paymentsBtn: {
    backgroundColor: "#2563eb30",
    borderWidth: 1,
    borderColor: "#3b82f6",
  },
  receiptBtn: {
    backgroundColor: "#d9770630",
    borderWidth: 1,
    borderColor: "#f59e0b",
  },
  closeBtn: {
    backgroundColor: "#ef4444",
  },
  miniActionText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#cbd5e1",
  },
  expandedPaymentsBox: {
    marginTop: 16,
    backgroundColor: "#1e293b",
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#10b981",
  },
  expandedPaymentsTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#a0aec0",
    marginBottom: 10,
  },
  noPaymentsText: {
    color: "#94a3b8",
    fontSize: 11,
    fontStyle: "italic",
  },
  paymentMiniRow: {
    borderBottomWidth: 1,
    borderColor: "#0f172a",
    paddingVertical: 8,
  },
  paymentMiniHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  paymentMiniDate: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  paymentMiniType: {
    fontSize: 9,
    color: "#34d399",
    fontWeight: "bold",
    backgroundColor: "#05966920",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  paymentMiniDetails: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
  },
  paymentMiniVal: {
    color: "#e2e8f0",
    fontWeight: "600",
  },
  paymentMiniRemarks: {
    fontSize: 10,
    color: "#64748b",
    marginTop: 2,
    fontStyle: "italic",
  },
});
