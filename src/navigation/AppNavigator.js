import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../screens/main/HomeScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import ChangePasswordScreen from '../screens/main/ChangePasswordScreen';
import WalletScreen from '../screens/main/WalletScreen';
import CreateWalletScreen from '../screens/main/CreateWalletScreen';
import WalletDetailScreen from '../screens/main/WalletDetailScreen';
import TransactionScreen from '../screens/main/TransactionScreen';
import CreateTransactionScreen from '../screens/main/CreateTransactionScreen';
import TransactionDetailScreen from '../screens/main/TransactionDetailScreen';
import BudgetScreen from '../screens/main/BudgetScreen';
import CreateBudgetScreen from '../screens/main/CreateBudgetScreen';
import BudgetDetailScreen from '../screens/main/BudgetDetailScreen';
import CategoryScreen from '../screens/main/CategoryScreen';
import CreateCategoryScreen from '../screens/main/CreateCategoryScreen';
import EditCategoryScreen from '../screens/main/EditCategoryScreen';
import CategoryDetailScreen from '../screens/main/CategoryDetailScreen';
import ReportScreen from '../screens/main/ReportScreen';
import ExportImportScreen from '../screens/main/ExportImportScreen';
import NotificationCenterScreen from '../screens/main/NotificationCenterScreen';
import SpendingBudgetScreen from '../screens/main/SpendingBudgetScreen';
import AddSpendingBudgetScreen from '../screens/main/AddSpendingBudgetScreen';
import AllocateBudgetScreen from '../screens/main/AllocateBudgetScreen';
import NotebookScreen from '../screens/main/NotebookScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import UserManagementScreen from '../screens/admin/UserManagementScreen';
import SystemConfigScreen from '../screens/admin/SystemConfigScreen';
import TransactionManagementScreen from '../screens/admin/TransactionManagementScreen';

const Stack = createStackNavigator();

const AppNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="Wallet" component={WalletScreen} />
      <Stack.Screen name="WalletDetail" component={WalletDetailScreen} />
      <Stack.Screen name="CreateWallet" component={CreateWalletScreen} />
      <Stack.Screen name="Transaction" component={TransactionScreen} />
      <Stack.Screen name="CreateTransaction" component={CreateTransactionScreen} />
      <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
      <Stack.Screen name="Budget" component={BudgetScreen} />
      <Stack.Screen name="CreateBudget" component={CreateBudgetScreen} />
      <Stack.Screen name="BudgetDetail" component={BudgetDetailScreen} />
      <Stack.Screen name="Category" component={CategoryScreen} />
      <Stack.Screen name="CreateCategory" component={CreateCategoryScreen} />
      <Stack.Screen name="EditCategory" component={EditCategoryScreen} />
      <Stack.Screen name="CategoryDetail" component={CategoryDetailScreen} />
      <Stack.Screen name="Report" component={ReportScreen} />
      <Stack.Screen name="ExportImport" component={ExportImportScreen} />
      <Stack.Screen name="NotificationCenter" component={NotificationCenterScreen} />
      <Stack.Screen name="SpendingBudget" component={SpendingBudgetScreen} />
      <Stack.Screen name="AddSpendingBudget" component={AddSpendingBudgetScreen} />
      <Stack.Screen name="AllocateBudget" component={AllocateBudgetScreen} />
      <Stack.Screen name="Notebook" component={NotebookScreen} />
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <Stack.Screen name="UserManagement" component={UserManagementScreen} />
      <Stack.Screen name="SystemConfig" component={SystemConfigScreen} />
      <Stack.Screen name="TransactionManagement" component={TransactionManagementScreen} />
    </Stack.Navigator>
  );
};

export default AppNavigator;
