import axios from "axios";

const API_URL = "http://localhost:5000/api";

export const getFoods = async () => {
  try {
    const response = await axios.get(`${API_URL}/foods`);

    return response.data.foods;
  } catch (error) {
    console.error("Error fetching foods:", error);
    throw error;
  }
};