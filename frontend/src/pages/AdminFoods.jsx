
import "./AdminFoods.css";
import { useEffect, useState } from "react";
import axios from "axios";
import {
    Plus,
    RefreshCw,
    Search,
    Pencil,
    Trash2,
    Eye,
    EyeOff,
    X,
} from "lucide-react";

function AdminFoods() {
    const API = "http://localhost:5000/api";
    const token = localStorage.getItem("token");

    const headers = {
        Authorization: `Bearer ${token}`,
    };

    const initialForm = {
        category_id: "",
        name: "",
        description: "",
        image_url: "",
        price: "",
        serving_size: "",
        calories: "",
        protein: "",
        carbs: "",
        fat: "",
        fiber: "",
        sugar: "",
        sodium: "",
        ingredients: "",
        allergens: "",
    };

    const [foods, setFoods] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState(initialForm);
    const [saving, setSaving] = useState(false);
    const [editingFoodId, setEditingFoodId] = useState(null);

    const fetchFoods = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await axios.get(`${API}/admin/foods`, {
                headers,
            });

            setFoods(response.data.foods);
        } catch (error) {
            console.error("Fetch Foods Error:", error);
            setError("Unable to load food items.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFoods();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setFormData({ ...initialForm });
        setEditingFoodId(null);
        setShowForm(false);
    };

    const handleAddFood = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);

            const numericFields = [
                "calories",
                "protein",
                "carbs",
                "fat",
                "fiber",
                "sugar",
                "sodium",
            ];

            const foodData = {
                ...formData,
                category_id: Number(formData.category_id),
                price: Number(formData.price),
                is_available: editingFoodId
                    ? foods.find((food) => Number(food.id) === Number(editingFoodId))?.is_available ?? true
                    : true,
            };

            numericFields.forEach((field) => {
                foodData[field] =
                    formData[field] === "" ? null : Number(formData[field]);
            });

            if (editingFoodId) {
                await axios.put(
                    `${API}/admin/foods/${editingFoodId}`,
                    foodData,
                    { headers }
                );

                alert("Food updated successfully!");
            } else {
                await axios.post(`${API}/admin/foods`, foodData, {
                    headers,
                });

                alert("Food added successfully!");
            }

            resetForm();
            await fetchFoods();
        } catch (error) {
            console.error("Save Food Error:", error);
            alert(
                error.response?.data?.message ||
                "Unable to save food item."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEditFood = (food) => {
        setEditingFoodId(food.id);

        setFormData({
            category_id: String(food.category_id || ""),
            name: food.name || "",
            description: food.description || "",
            image_url: food.image_url || "",
            price: String(food.price ?? ""),
            serving_size: food.serving_size || "",
            calories: String(food.calories ?? ""),
            protein: String(food.protein ?? ""),
            carbs: String(food.carbs ?? ""),
            fat: String(food.fat ?? ""),
            fiber: String(food.fiber ?? ""),
            sugar: String(food.sugar ?? ""),
            sodium: String(food.sodium ?? ""),
            ingredients: food.ingredients || "",
            allergens: food.allergens || "",
        });

        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const toggleAvailability = async (food) => {
        try {
            await axios.patch(
                `${API}/admin/foods/${food.id}/availability`,
                { is_available: !food.is_available },
                { headers }
            );

            await fetchFoods();
        } catch (error) {
            console.error("Availability Error:", error);
            alert("Unable to update food availability.");
        }
    };

    const deleteFood = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this food?"
        );

        if (!confirmDelete) return;

        try {
            await axios.delete(`${API}/admin/foods/${id}`, {
                headers,
            });

            alert("Food deleted successfully!");
            await fetchFoods();
        } catch (error) {
            console.error("Delete Food Error:", error);
            alert(
                error.response?.data?.message ||
                "Unable to delete food item."
            );
        }
    };

    const filteredFoods = foods.filter((food) =>
        food.name.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="admin-foods">
                <p>Loading food items...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="admin-foods">
                <p className="admin-food-error">{error}</p>
                <button onClick={fetchFoods}>Try Again</button>
            </div>
        );
    }

    return (
        <div className="admin-foods">

            <div className="admin-foods-header">
                <div>
                    <h1>Food Management</h1>
                    <p>Manage your OneDiet food products and nutrition details.</p>
                </div>

                <button
                    onClick={() => {
                        if (showForm) {
                            resetForm();
                        } else {
                            resetForm();
                            setShowForm(true);
                        }
                    }}
                >
                    {showForm ? <X size={18} /> : <Plus size={18} />}
                    {showForm ? "Close Form" : "Add New Food"}
                </button>
            </div>

            <div className="admin-foods-toolbar">
                <input
                    className="admin-foods-search"
                    type="text"
                    placeholder="Search food items..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <button onClick={fetchFoods}>
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {showForm && (
                <div className="admin-food-form-container">
                    <h2>
                        {editingFoodId ? "Edit Food Item" : "Add New Food Item"}
                    </h2>

                    <form className="admin-food-form" onSubmit={handleAddFood}>

                        <input
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Food Name *"
                            required
                        />

                        <select
                            name="category_id"
                            value={formData.category_id}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select Category *</option>
                            <option value="1">Healthy Food</option>
                            <option value="2">High Protein</option>
                            <option value="3">Weight Loss</option>
                            <option value="4">Weight Gain</option>
                        </select>

                        <textarea
                            className="full-width"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Food Description"
                        />

                        <input
                            name="image_url"
                            value={formData.image_url}
                            onChange={handleChange}
                            placeholder="Image URL"
                        />

                        <input
                            name="price"
                            type="number"
                            value={formData.price}
                            onChange={handleChange}
                            placeholder="Price (₹) *"
                            min="0"
                            step="0.01"
                            required
                        />

                        <input
                            name="serving_size"
                            value={formData.serving_size}
                            onChange={handleChange}
                            placeholder="Serving Size (e.g. 250g)"
                        />

                        {[
                            "calories",
                            "protein",
                            "carbs",
                            "fat",
                            "fiber",
                            "sugar",
                            "sodium",
                        ].map((field) => (
                            <input
                                key={field}
                                type="number"
                                name={field}
                                value={formData[field]}
                                onChange={handleChange}
                                placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                                min="0"
                                step="0.01"
                            />
                        ))}

                        <textarea
                            name="ingredients"
                            value={formData.ingredients}
                            onChange={handleChange}
                            placeholder="Ingredients"
                        />

                        <input
                            name="allergens"
                            value={formData.allergens}
                            onChange={handleChange}
                            placeholder="Allergens"
                        />

                        <button
                            className="admin-food-submit"
                            type="submit"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : editingFoodId
                                    ? "Update Food"
                                    : "Save Food"}
                        </button>

                        <button
                            className="admin-food-cancel"
                            type="button"
                            onClick={resetForm}
                        >
                            Cancel
                        </button>
                    </form>
                </div>
            )}

            <div className="admin-foods-summary">
                <h2>All Food Items ({foods.length})</h2>
                <span>{filteredFoods.length} items found</span>
            </div>

            {filteredFoods.length === 0 ? (
                <p>No food items found.</p>
            ) : (
                <div className="admin-foods-grid">
                    {filteredFoods.map((food) => (
                        <div className="admin-food-card" key={food.id}>

                            {food.image_url ? (
                                <img src={food.image_url} alt={food.name} />
                            ) : (
                                <div className="admin-food-no-image">
                                    No Image Available
                                </div>
                            )}

                            <div className="admin-food-card-content">
                                <span className="admin-food-category">
                                    {food.category_name}
                                </span>

                                <h3>{food.name}</h3>

                                <p>{food.description || "No description available."}</p>

                                <div className="admin-food-price">
                                    ₹{Number(food.price).toLocaleString("en-IN")}
                                </div>

                                <span
                                    className={`admin-food-status ${
                                        food.is_available ? "available" : "unavailable"
                                    }`}
                                >
                                    {food.is_available ? "Available" : "Unavailable"}
                                </span>

                                <div className="admin-food-actions">
                                    <button onClick={() => handleEditFood(food)}>
                                        <Pencil size={15} />
                                        Edit
                                    </button>

                                    <button onClick={() => toggleAvailability(food)}>
                                        {food.is_available ? (
                                            <EyeOff size={15} />
                                        ) : (
                                            <Eye size={15} />
                                        )}
                                        {food.is_available ? "Disable" : "Enable"}
                                    </button>

                                    <button
                                        className="delete-btn"
                                        onClick={() => deleteFood(food.id)}
                                    >
                                        <Trash2 size={15} />
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminFoods;
