
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  ArrowLeft,
  LogOut,
  Edit,
  Save,
  X,
  Lock,
  KeyRound,
} from "lucide-react";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
  });

  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login");
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/auth/profile",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch profile");
        }

        setUser(data.user);
        setFormData({
          full_name: data.user.full_name || "",
          phone: data.user.phone || "",
        });

        localStorage.setItem("user", JSON.stringify(data.user));

      } catch (error) {
        console.error("Profile Error:", error.message);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:5000/api/auth/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed");
      }

      setUser(data.user);
      setFormData({
        full_name: data.user.full_name || "",
        phone: data.user.phone || "",
      });

      localStorage.setItem("user", JSON.stringify(data.user));

      setIsEditing(false);
      setMessage("Profile updated successfully!");

    } catch (error) {
      setMessage(error.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:5000/api/auth/change-password",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(passwordData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password change failed");
      }

      setPasswordData({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });

      setShowPasswordForm(false);
      setMessage("Password changed successfully!");

    } catch (error) {
      setMessage(error.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (loading) {
    return <div className="auth-page">Loading profile...</div>;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="auth-page profile-page">
      <div className="auth-card profile-card">
        <h1>My Profile</h1>
        <p>Welcome to your OneDiet account.</p>

        {!showPasswordForm && (
          <>
            {isEditing ? (
              <form onSubmit={handleSave}>
                <div className="auth-input">
                  <User size={18} />
                  <input
                    type="text"
                    name="full_name"
                    placeholder="Full Name"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="auth-input">
                  <Phone size={18} />
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Phone Number"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>

                <button type="submit" disabled={saving}>
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      full_name: user.full_name || "",
                      phone: user.phone || "",
                    });
                    setIsEditing(false);
                    setMessage("");
                  }}
                >
                  <X size={17} /> Cancel
                </button>
              </form>
            ) : (
              <>
                <div className="auth-input">
                  <User size={18} />
                  <span>{user.full_name || "User"}</span>
                </div>

                <div className="auth-input">
                  <Mail size={18} />
                  <span>{user.email}</span>
                </div>

                <div className="auth-input">
                  <Phone size={18} />
                  <span>{user.phone || "Not provided"}</span>
                </div>

                <button onClick={() => {
                  setMessage("");
                  setIsEditing(true);
                }}>
                  <Edit size={17} /> Edit Profile
                </button>

                <button onClick={() => {
                  setMessage("");
                  setShowPasswordForm(true);
                }}>
                  <KeyRound size={17} /> Change Password
                </button>
              </>
            )}
          </>
        )}

        {showPasswordForm && (
          <form onSubmit={handleChangePassword}>
            <div className="auth-input">
              <Lock size={18} />
              <input
                type="password"
                name="current_password"
                placeholder="Current Password"
                value={passwordData.current_password}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="auth-input">
              <Lock size={18} />
              <input
                type="password"
                name="new_password"
                placeholder="New Password (minimum 8 characters)"
                value={passwordData.new_password}
                onChange={handlePasswordChange}
                minLength={8}
                required
              />
            </div>

            <div className="auth-input">
              <Lock size={18} />
              <input
                type="password"
                name="confirm_password"
                placeholder="Confirm New Password"
                value={passwordData.confirm_password}
                onChange={handlePasswordChange}
                minLength={8}
                required
              />
            </div>

            <button type="submit" disabled={saving}>
              <Save size={17} />
              {saving ? "Updating..." : "Update Password"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowPasswordForm(false);
                setPasswordData({
                  current_password: "",
                  new_password: "",
                  confirm_password: "",
                });
                setMessage("");
              }}
            >
              <X size={17} /> Cancel
            </button>
          </form>
        )}

        {message && (
          <p className="auth-message">{message}</p>
        )}

        <button onClick={() => navigate("/")}>
          <ArrowLeft size={17} /> Back to Home
        </button>

        <button onClick={handleLogout}>
          <LogOut size={17} /> Logout
        </button>
      </div>
    </div>
  );
}

export default Profile;
