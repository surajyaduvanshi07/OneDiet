
import axios from "axios";

const API_URL = "http://localhost:5000/api/favorites";

// Get logged-in user's favorites
export const getFavorites = async () => {
  const token = localStorage.getItem("token");

  const response = await axios.get(API_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data.favorites;
};

// Add food to favorites
export const addFavorite = async (foodId) => {
  const token = localStorage.getItem("token");

  const response = await axios.post(
    `${API_URL}/${foodId}`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

// Remove food from favorites
export const removeFavorite = async (foodId) => {
  const token = localStorage.getItem("token");

  const response = await axios.delete(`${API_URL}/${foodId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
