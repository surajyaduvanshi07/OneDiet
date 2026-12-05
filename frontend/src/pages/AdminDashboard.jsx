
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  IndianRupee,
  RefreshCw,
  Plus,
  ArrowRight,
  Clock,
} from "lucide-react";

function AdminDashboard() {
  const navigate = useNavigate();

  const API = "http://localhost:5000/api";

  const [stats, setStats] = useState({
    totalOrders: 0,
    totalUsers: 0,
    totalFoods: 0,
    totalRevenue: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [statsResponse, ordersResponse] = await Promise.all([
        axios.get(`${API}/admin/stats`, {
          headers: getHeaders(),
        }),
        axios.get(`${API}/admin/recent-orders`, {
          headers: getHeaders(),
        }),
      ]);

      setStats(statsResponse.data.stats);
      setRecentOrders(ordersResponse.data.orders);
    } catch (error) {
      console.error("Dashboard Error:", error);

      setError(
        error.response?.data?.message ||
        "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const cards = [
    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: ShoppingBag,
    },
    {
      title: "Total Customers",
      value: stats.totalUsers,
      icon: Users,
    },
    {
      title: "Food Items",
      value: stats.totalFoods,
      icon: UtensilsCrossed,
    },
    {
      title: "Paid Revenue",
      value: `₹${Number(stats.totalRevenue).toLocaleString("en-IN")}`,
      icon: IndianRupee,
    },
  ];

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) => {
    return String(status || "pending")
      .toLowerCase()
      .replace(/\s+/g, "-");
  };

  return (
    <div className="admin-dashboard">

      {/* Header */}
      <header className="admin-header">
        <div>
          <h1>
            <LayoutDashboard size={27} />
            Admin Dashboard
          </h1>
          <p>Welcome to OneDiet Administration</p>
        </div>

        <button onClick={fetchDashboard} disabled={loading}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      {error && <p className="admin-error">{error}</p>}

      {/* Statistics */}
      {loading ? (
        <p className="admin-loading">Loading dashboard...</p>
      ) : (
        <>
          <div className="admin-stats-grid">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div className="admin-stat-card" key={card.title}>
                  <div className="admin-stat-icon">
                    <Icon size={25} />
                  </div>

                  <div>
                    <p>{card.title}</p>
                    <h2>{card.value}</h2>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Actions */}
          <section className="admin-quick-section">
            <h2>Quick Actions</h2>

            <div className="admin-quick-grid">
              <button
                className="admin-quick-card"
                onClick={() => navigate("/admin/foods")}
              >
                <Plus size={21} />
                <span>
                  <strong>Add New Food</strong>
                  <small>Manage your food products</small>
                </span>
                <ArrowRight size={18} />
              </button>

              <button
                className="admin-quick-card"
                onClick={() => navigate("/admin/foods")}
              >
                <UtensilsCrossed size={21} />
                <span>
                  <strong>Manage Foods</strong>
                  <small>Update availability and details</small>
                </span>
                <ArrowRight size={18} />
              </button>
            </div>
          </section>

          {/* Recent Orders */}
          <section className="admin-recent-section">
            <div className="admin-section-header">
              <div>
                <h2>Recent Orders</h2>
                <p>Latest 5 customer orders</p>
              </div>

              <span>
                <Clock size={16} />
                Latest Activity
              </span>
            </div>

            {recentOrders.length === 0 ? (
              <div className="admin-empty-orders">
                No orders found yet.
              </div>
            ) : (
              <div className="admin-orders-table-wrapper">
                <table className="admin-orders-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Payment</th>
                      <th>Order Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          <strong>{order.order_number}</strong>
                        </td>

                        <td>{order.customer_name || "Unknown"}</td>

                        <td>{formatDate(order.created_at)}</td>

                        <td>
                          ₹{Number(order.total_amount).toLocaleString("en-IN")}
                        </td>

                        <td>
                          <span
                            className={`admin-order-badge ${getStatusClass(
                              order.payment_status
                            )}`}
                          >
                            {order.payment_status}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`admin-order-badge ${getStatusClass(
                              order.order_status
                            )}`}
                          >
                            {order.order_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default AdminDashboard;
