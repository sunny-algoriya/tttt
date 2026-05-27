import { Route, Routes } from "react-router-dom";

import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Accounts from "./pages/Accounts.jsx";
import AccountReport from "./pages/AccountReport.jsx";
import Categories from "./pages/Categories.jsx";
import CategoryReport from "./pages/CategoryReport.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Login from "./pages/Login.jsx";
import NotFound from "./pages/NotFound.jsx";
import People from "./pages/People.jsx";
import PersonReport from "./pages/PersonReport.jsx";
import Register from "./pages/Register.jsx";
import Transactions from "./pages/Transactions.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="accounts/:accountId/report" element={<AccountReport />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="people" element={<People />} />
        <Route path="people/:personId/report" element={<PersonReport />} />
        <Route path="categories" element={<Categories />} />
        <Route path="categories/:categoryId/report" element={<CategoryReport />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
