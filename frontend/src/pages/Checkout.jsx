
import { useState } from "react";
import {
  ArrowLeft,
  MapPin,
  User,
  ShoppingBag,
  CheckCircle,
} from "lucide-react";
import "./Checkout.css";

function Checkout({ cart, totalPrice, onBack, onPlaceOrder }) {
  const [details, setDetails] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    pincode: "",
    instructions: "",
  });

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState(null);

  const deliveryCharge = totalPrice >= 499 ? 0 : 40;
  const grandTotal = totalPrice + deliveryCharge;

  const handleChange = (e) => {
    setDetails({
      ...details,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    const order = {
      customer: details,
      items: cart,
      subtotal: totalPrice,
      deliveryCharge,
      total: grandTotal,
      orderDate: new Date().toISOString(),
    };

    try {
      const response = await onPlaceOrder(order);

      setPlacedOrder(response.order);
      setOrderPlaced(true);
    } catch (error) {
      console.error("Place Order Error:", error);

      setError(
        error.response?.data?.message ||
          error.message ||
          "Unable to place order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (orderPlaced) {
    return (
      <div className="checkout-success">
        <CheckCircle size={75} />
        <h1>Order Placed Successfully!</h1>
        <p>Thank you for choosing OneDiet.</p>
        <p>Your order has been saved successfully.</p>

        {placedOrder && (
          <>
            <p>
              Order Number: <strong>{placedOrder.order_number}</strong>
            </p>
            <p>
              Total Amount: <strong>₹{placedOrder.total_amount}</strong>
            </p>
          </>
        )}

        <button onClick={onBack}>Back to Home</button>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <button onClick={onBack}>
          <ArrowLeft size={19} /> Back to Cart
        </button>
        <h2>
          OneDiet<span>.</span>
        </h2>
        <p>Secure Checkout</p>
      </header>

      <div className="checkout-container">
        <div className="checkout-form-section">
          <h1>Complete Your Order</h1>
          <p className="checkout-subtitle">
            Enter your details for home delivery.
          </p>

          <form onSubmit={handleSubmit}>
            <h3>
              <User size={20} /> Personal Details
            </h3>

            <label>Full Name</label>
            <input
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              value={details.fullName}
              onChange={handleChange}
              required
            />

            <label>Mobile Number</label>
            <input
              type="tel"
              name="phone"
              placeholder="10-digit mobile number"
              value={details.phone}
              onChange={handleChange}
              pattern="[6-9][0-9]{9}"
              title="Enter a valid 10-digit Indian mobile number"
              required
            />

            <h3>
              <MapPin size={20} /> Delivery Address
            </h3>

            <label>Full Address</label>
            <textarea
              name="address"
              placeholder="House number, street, area..."
              value={details.address}
              onChange={handleChange}
              required
            />

            <div className="checkout-row">
              <div>
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  placeholder="Your city"
                  value={details.city}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label>PIN Code</label>
                <input
                  type="text"
                  name="pincode"
                  placeholder="6-digit PIN"
                  value={details.pincode}
                  onChange={handleChange}
                  pattern="[1-9][0-9]{5}"
                  title="Enter a valid 6-digit Indian PIN code"
                  required
                />
              </div>
            </div>

            <label>Delivery Instructions (Optional)</label>
            <textarea
              name="instructions"
              placeholder="Any special delivery instructions?"
              value={details.instructions}
              onChange={handleChange}
            />

            {error && (
              <p className="checkout-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="place-order-btn"
              disabled={loading}
            >
              {loading
                ? "Placing Order..."
                : `Place Order – ₹${grandTotal}`}
            </button>
          </form>
        </div>

        <div className="checkout-summary">
          <h2>
            <ShoppingBag size={21} /> Order Summary
          </h2>

          {cart.map((item) => (
            <div className="checkout-item" key={item.id}>
              <img src={item.image} alt={item.name} />
              <div>
                <h4>{item.name}</h4>
                <p>Quantity: {item.quantity}</p>
              </div>
              <strong>₹{item.price * item.quantity}</strong>
            </div>
          ))}

          <div className="summary-line">
            <span>Subtotal</span>
            <span>₹{totalPrice}</span>
          </div>

          <div className="summary-line">
            <span>Delivery</span>
            <span>
              {deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}
            </span>
          </div>

          <p className="free-delivery-note">
            {deliveryCharge === 0
              ? "You have unlocked free delivery!"
              : `Add ₹${499 - totalPrice} more for free delivery.`}
          </p>

          <div className="summary-total">
            <span>Total</span>
            <strong>₹{grandTotal}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
