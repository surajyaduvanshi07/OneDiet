
import { useState, useEffect } from "react";
import { Mail, ShieldCheck } from "lucide-react";
import { useLocation, useNavigate, Link } from "react-router-dom";

function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!email) {
      setError("Email not found. Please request OTP again.");
      return;
    }

    if (otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/verify-reset-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, otp }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      navigate("/reset-password", {
        state: {
          email,
          resetToken: data.resetToken,
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setMessage("");
    setError("");

    if (!email) {
      setError("Email not found. Please request OTP again.");
      return;
    }

    if (cooldown > 0) return;

    try {
      setResending(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/forgot-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to resend OTP.");
      }

      setOtp("");
      setCooldown(60);
      setMessage(data.message || "OTP request processed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-home">
          <ShieldCheck size={36} />
        </div>

        <h2>Verify OTP</h2>

        <p>
          Enter the 6-digit verification code sent to your email.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="auth-input">
            <Mail size={18} />

            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              maxLength="6"
              inputMode="numeric"
              required
            />
          </div>

          {error && <p className="auth-message">{error}</p>}
          {message && <p className="auth-message">{message}</p>}

          <button type="submit" disabled={loading || resending}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <div className="auth-switch">
          <button
            type="button"
            onClick={handleResendOTP}
            disabled={resending || loading || cooldown > 0}
          >
            {resending
              ? "Sending..."
              : cooldown > 0
              ? `Resend OTP in ${cooldown}s`
              : "Resend OTP"}
          </button>
        </div>

        <div className="auth-switch">
          <Link to="/forgot-password">Change Email</Link>
        </div>
      </div>
    </div>
  );
}

export default VerifyOTP;
