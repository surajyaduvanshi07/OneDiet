
import { useState } from "react";
import { Mail, ShieldCheck } from "lucide-react";
import { useLocation, useNavigate, Link } from "react-router-dom";

function LoginOTP() {
    const location = useLocation();
    const navigate = useNavigate();

    const email = location.state?.email || "";

    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const handleVerifyOTP = async (e) => {
        e.preventDefault();

        if (!email) {
            navigate("/login");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                "http://localhost:5000/api/auth/verify-login-otp",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        email,
                        otp,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            setMessage("Login successful!");

            setTimeout(() => {
                navigate("/");
            }, 700);

        } catch (error) {
            setMessage(error.message || "OTP verification failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h1>Verify Your Email</h1>
                <p>Enter the OTP sent to your registered email.</p>

                <div className="auth-input">
                    <Mail size={18} />
                    <input
                        type="email"
                        value={email}
                        readOnly
                    />
                </div>

                <form onSubmit={handleVerifyOTP}>
                    <div className="auth-input">
                        <ShieldCheck size={18} />
                        <input
                            type="text"
                            placeholder="Enter 6-digit OTP"
                            value={otp}
                            onChange={(e) =>
                                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                            }
                            maxLength={6}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading || otp.length !== 6}
                    >
                        {loading ? "Verifying..." : "Verify OTP"}
                    </button>
                </form>

                {message && (
                    <p className="auth-message">{message}</p>
                )}

                <div className="auth-home">
                    <Link to="/login">← Back to Login</Link>
                </div>
            </div>
        </div>
    );
}

export default LoginOTP;
