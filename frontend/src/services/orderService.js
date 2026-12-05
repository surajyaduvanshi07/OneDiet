
import axios from "axios";

const API_URL = "/api/orders";

// Place New Order
export const placeOrder = async (orderData) => {
  const token = localStorage.getItem("token");

  const response = await axios.post(
    API_URL,
    {
      customer: orderData.customer,
      items: orderData.items,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
