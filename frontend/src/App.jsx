
import { useState, useEffect } from "react";
import {
  Search,
  ShoppingBag,
  Menu,
  ArrowRight,
  Leaf,
  Sparkles,
  Heart,
  X,
  Plus,
  Minus,
  Trash2,
  UserRound,
  Package,
  LogOut,
  LayoutDashboard,
} from "lucide-react";

import { placeOrder } from "./services/orderService";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import AdminFoods from "./pages/AdminFoods";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOTP from "./pages/VerifyOTP";
import ResetPassword from "./pages/ResetPassword";
import Checkout from "./pages/Checkout";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import LoginOTP from "./pages/LoginOTP";
import AdminLayout from "./components/AdminLayout";
import NutritionChatbot from "./components/NutritionChatbot";
import { getFoods } from "./services/foodService";
import {
  getFavorites,
  addFavorite,
  removeFavorite,
} from "./services/favorites";
import "./App.css";


const foodImages = {
  "Healthy Food":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
  "High Protein":
    "https://images.unsplash.com/photo-1547592180-85f173990554?w=600",
  "Weight Loss":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
  "Weight Gain":
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600",
};

const categories = [
  "All",
  "Healthy Food",
  "High Protein",
  "Weight Loss",
  "Weight Gain",
];

function Home() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Authentication states
  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem("token"))
  );

  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setIsLoggedIn(false);
    setCurrentUser(null);
    setFavorites([]);
    setShowFavorites(false);
    setShowProfileMenu(false);
  };

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("default");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  const [favorites, setFavorites] = useState([]);

  const [showFavorites, setShowFavorites] = useState(false);

  // Load favorites from database
  useEffect(() => {
    const fetchFavorites = async () => {
      if (!isLoggedIn) {
        setFavorites([]);
        return;
      }

      try {
        const data = await getFavorites();

        const favoriteIds = data.map((item) =>
          Number(item.food_item_id)
        );

        setFavorites(favoriteIds);
      } catch (error) {
        console.error("Fetch Favorites Error:", error);
      }
    };

    fetchFavorites();
  }, [isLoggedIn]);

  const isFavorite = (id) => favorites.includes(id);

  // Add or remove favorite using database
  const toggleFavorite = async (meal) => {
    if (!isLoggedIn) {
      alert("Please login to add meals to your favorites.");
      return;
    }

    try {
      if (favorites.includes(meal.id)) {
        await removeFavorite(meal.id);

        setFavorites((previousFavorites) =>
          previousFavorites.filter((id) => id !== meal.id)
        );
      } else {
        await addFavorite(meal.id);

        setFavorites((previousFavorites) =>
          previousFavorites.includes(meal.id)
            ? previousFavorites
            : [...previousFavorites, meal.id]
        );
      }
    } catch (error) {
      console.error("Toggle Favorite Error:", error);

      alert(
        error.response?.data?.message ||
        "Unable to update favorites. Please try again."
      );
    }
  };

  const fetchMeals = async () => {
    try {
      setLoading(true);
      setError("");

      const foods = await getFoods();

      const formattedFoods = foods.map((food) => ({
        ...food,
        id: Number(food.id),
        name: food.name,
        category: food.category_name,
        is_available: food.is_available,
        price: Number(food.price),
        calories: Number(food.calories),
        protein: Number(food.protein),
        carbs: Number(food.carbs),
        fat: Number(food.fat),
        image:
          food.image_url ||
          foodImages[food.category_name] ||
          foodImages["Healthy Food"],
      }));

      setMeals(formattedFoods);
    } catch (err) {
      setError("Unable to load meals. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeals();
  }, []);

  const filteredMeals = meals.filter((meal) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      meal.name.toLowerCase().includes(searchText) ||
      meal.description?.toLowerCase().includes(searchText) ||
      meal.category?.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      meal.category?.toLowerCase() === selectedCategory.toLowerCase();

    const matchesFavorites =
      !showFavorites || favorites.includes(meal.id);

    const matchesAvailability =
      availabilityFilter === "all" ||
      (availabilityFilter === "available" && meal.is_available) ||
      (availabilityFilter === "unavailable" && !meal.is_available);

    return (
      matchesSearch &&
      matchesCategory &&
      matchesFavorites &&
      matchesAvailability
    );
  });

  const sortedMeals = [...filteredMeals].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "calories-low":
        return a.calories - b.calories;
      case "protein-high":
        return b.protein - a.protein;
      default:
        return 0;
    }
  });

  const searchSuggestions = search.trim()
    ? meals
      .filter((meal) =>
        meal.name.toLowerCase().includes(search.trim().toLowerCase())
      )
      .slice(0, 5)
    : [];

  const handleSearchSubmit = (e) => {
    e.preventDefault();

    const searchText = search.trim().toLowerCase();
    if (!searchText) return;

    const exactMatch = meals.find(
      (meal) => meal.name.toLowerCase() === searchText
    );

    setShowSuggestions(false);

    if (exactMatch) {
      setShowFavorites(false);
      setSelectedFood(exactMatch);
      return;
    }

    document.getElementById("menu")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const handleSuggestionClick = (meal) => {
    setSearch(meal.name);
    setSelectedCategory("All");
    setShowFavorites(false);
    setShowSuggestions(false);
    setSelectedFood(meal);
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setShowFavorites(false);
    setSearch("");
    setShowSuggestions(false);

    document.getElementById("menu")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const openFavorites = () => {
    setShowFavorites(true);
    setSelectedCategory("All");
    setSearch("");
    setShowSuggestions(false);
    setMenuOpen(false);

    document.getElementById("menu")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const openAllMeals = () => {
    setShowFavorites(false);
    setSelectedCategory("All");
    setSearch("");
    setMenuOpen(false);
  };

  const addToCart = (meal) => {
    setCart((previousCart) => {
      const existingItem = previousCart.find(
        (item) => item.id === meal.id
      );

      if (existingItem) {
        return previousCart.map((item) =>
          item.id === meal.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...meal, quantity: 1 }];
    });

    setShowCart(true);
  };

  const updateQuantity = (id, amount) => {
    setCart((previousCart) =>
      previousCart
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((previousCart) =>
      previousCart.filter((item) => item.id !== id)
    );
  };

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const totalPrice = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const handlePlaceOrder = async (order) => {
    const response = await placeOrder(order);

    setCart([]);

    return response;
  };

  if (showCheckout) {
    return (
      <Checkout
        cart={cart}
        totalPrice={totalPrice}
        onBack={() => {
          setShowCheckout(false);
          setShowCart(true);
        }}
        onPlaceOrder={handlePlaceOrder}
      />
    );
  }

  return (
    <div className="app">
      <nav className="navbar">
        <a href="#home" className="logo" onClick={openAllMeals}>
          <Leaf size={25} />
          OneDiet<span>.</span>
        </a>

        <div className={`nav-links ${menuOpen ? "active" : ""}`}>
          <a href="#home" onClick={openAllMeals}>Home</a>
          <a href="#menu" onClick={openAllMeals}>Menu</a>

          <a
            href="#menu"
            className={showFavorites ? "active" : ""}
            onClick={openFavorites}
          >
            <Heart size={15} className="nav-heart-icon" />
            Favorites ({favorites.length})
          </a>

          <a
            href="#categories"
            onClick={() => {
              setMenuOpen(false);
              setShowFavorites(false);
            }}
          >
            Categories
          </a>

          <a
            href="#about"
            onClick={() => {
              setMenuOpen(false);
              setShowFavorites(false);
            }}
          >
            About
          </a>

          <a
            href="#assistant"
            onClick={() => {
              setMenuOpen(false);
              setShowFavorites(false);
            }}
          >
            AI Assistant
          </a>
        </div>

        <div className="nav-actions">
          <button
            className="cart-btn"
            onClick={() => setShowCart(true)}
            aria-label="Open cart"
          >
            <ShoppingBag size={20} />
            {totalItems > 0 && (
              <span className="cart-count">{totalItems}</span>
            )}
          </button>

          {/* Authentication Navbar */}

          {isLoggedIn && currentUser?.role === "admin" && (
            <Link
              to="/admin"
              className="profile-btn"
              title="Admin Dashboard"
              aria-label="Admin Dashboard"
              onClick={() => {
                setShowProfileMenu(false);
                setMenuOpen(false);
              }}
            >
              <LayoutDashboard size={21} />
            </Link>
          )}
          {isLoggedIn ? (
            <div className="profile-menu-wrapper">
              <button
                className="profile-btn"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                aria-label="Open profile menu"
                aria-expanded={showProfileMenu}
              >
                <UserRound size={21} />
              </button>

              {showProfileMenu && (
                <div className="profile-dropdown">
                  <Link
                    to={currentUser?.role === "admin" ? "/admin" : "/profile"}
                    onClick={() => {
                      setShowProfileMenu(false);
                      setMenuOpen(false);
                    }}
                  >
                    {currentUser?.role === "admin" ? (
                      <LayoutDashboard size={16} />
                    ) : (
                      <UserRound size={16} />
                    )}

                    {currentUser?.role === "admin" ? "Admin Dashboard" : "My Profile"}
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      alert("My Orders feature is coming soon!");
                    }}
                  >
                    <Package size={16} />
                    My Orders
                  </button>

                  <button
                    type="button"
                    className="logout-option"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="login-btn">Login</Link>
              <Link to="/signup" className="login-btn">Sign Up</Link>
            </>
          )}

          <button
            className="menu-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <span className="hero-tag">
            <Leaf size={16} /> Eat Healthy, Live Better
          </span>

          <h1>
            Healthy Food for a <span>Better Life.</span>
          </h1>

          <p>
            Discover delicious and nutritious meals designed for your
            fitness goals. Eat better, feel better and live better with
            OneDiet.
          </p>

          <div className="hero-buttons">
            <a href="#menu" className="primary-btn" onClick={openAllMeals}>
              Explore Menu <ArrowRight size={18} />
            </a>
            <a href="#about" className="secondary-btn">Learn More</a>
          </div>
        </div>

        <div className="hero-image">
          <img
            src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1000"
            alt="Healthy food bowl"
          />
        </div>
      </section>

      <section className="search-section">
        <div className="search-wrapper">
          <form className="search-box" onSubmit={handleSearchSubmit}>
            <Search size={21} />

            <input
              type="text"
              placeholder="Search meals, categories..."
              value={search}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setSearch(e.target.value);
                setShowSuggestions(true);
              }}
            />

            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setShowSuggestions(false);
                }}
                aria-label="Clear search"
              >
                <X size={18} />
              </button>
            )}
          </form>

          {showSuggestions && search.trim() && (
            <div className="search-suggestions">
              {searchSuggestions.length > 0 ? (
                searchSuggestions.map((meal) => (
                  <button
                    type="button"
                    className="search-suggestion-item"
                    key={meal.id}
                    onClick={() => handleSuggestionClick(meal)}
                  >
                    <img src={meal.image} alt={meal.name} />
                    <div>
                      <strong>{meal.name}</strong>
                      <span>₹{meal.price} · {meal.category}</span>
                    </div>
                    <ArrowRight size={17} />
                  </button>
                ))
              ) : (
                <p className="suggestion-empty">
                  No matching dishes found.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="categories-section" id="categories">
        <div className="section-heading">
          <span>OUR CATEGORIES</span>
          <h2>Eat According to Your Goals</h2>
          <p>Choose meals that match your lifestyle and fitness goals.</p>
        </div>

        <div className="categories-grid">
          <button className="category-card" onClick={() => handleCategoryChange("Healthy Food")}>
            <div className="category-icon">🥗</div>
            <h3>Healthy Food</h3>
            <p>Fresh and nutritious meals.</p>
          </button>

          <button className="category-card" onClick={() => handleCategoryChange("High Protein")}>
            <div className="category-icon">💪</div>
            <h3>High Protein</h3>
            <p>Protein-rich meals for fitness.</p>
          </button>

          <button className="category-card" onClick={() => handleCategoryChange("Weight Loss")}>
            <div className="category-icon">⚖️</div>
            <h3>Weight Loss</h3>
            <p>Balanced meals for your goals.</p>
          </button>

          <button className="category-card" onClick={() => handleCategoryChange("Weight Gain")}>
            <div className="category-icon">🏋️</div>
            <h3>Weight Gain</h3>
            <p>Energy-rich and filling meals.</p>
          </button>
        </div>
      </section>

      <section className="meals-section" id="menu">
        <div className="section-heading">
          <span>{showFavorites ? "YOUR COLLECTION" : "OUR MENU"}</span>

          <h2>
            {showFavorites
              ? "Your Favorite Meals"
              : "Explore Our Popular Meals"}
          </h2>

          <p>
            {showFavorites
              ? "All the meals you have saved in one place."
              : "Discover food that tastes good and supports your goals."}
          </p>
        </div>

        {!showFavorites && (
          <div className="category-filters">
            {categories.map((category) => (
              <button
                key={category}
                className={`category-filter-btn ${selectedCategory === category ? "active" : ""}`}
                onClick={() => handleCategoryChange(category)}
              >
                {category === "All" ? "All Meals" : category}
              </button>
            ))}
          </div>
        )}

        <div className="sorting-container">
          <div className="availability-filter">
            <label htmlFor="availability-filter">Availability:</label>

            <select
              id="availability-filter"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
            >
              <option value="all">All Foods</option>
              <option value="available">Available</option>
              <option value="unavailable">Out of Stock</option>
            </select>
          </div>

          <label htmlFor="meal-sort">Sort Meals:</label>
          <select
            id="meal-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="default">Recommended</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="calories-low">Calories: Low to High</option>
            <option value="protein-high">Protein: High to Low</option>
          </select>
        </div>

        {loading ? (
          <p className="no-results">Loading meals from OneDiet database...</p>
        ) : error ? (
          <div className="no-results">
            <p>{error}</p>
            <button className="primary-btn" onClick={fetchMeals}>
              Try Again
            </button>
          </div>
        ) : sortedMeals.length > 0 ? (
          <div className="meals-grid">
            {sortedMeals.map((meal) => (
              <div
                className="meal-card"
                key={meal.id}
                onClick={() => setSelectedFood(meal)}
                style={{ cursor: "pointer" }}
              >
                <div className="meal-image">
                  <img src={meal.image} alt={meal.name} />
                  <span className="meal-category">{meal.category}</span>

                  {!meal.is_available && (
                    <span className="availability-badge">Out of Stock</span>
                  )}

                  <button
                    className={`favorite-btn ${isFavorite(meal.id) ? "favorited" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(meal);
                    }}
                    aria-label={
                      isFavorite(meal.id)
                        ? `Remove ${meal.name} from favorites`
                        : `Add ${meal.name} to favorites`
                    }
                    title={
                      isFavorite(meal.id)
                        ? "Remove from Favorites"
                        : "Add to Favorites"
                    }
                  >
                    <Heart
                      size={20}
                      fill={isFavorite(meal.id) ? "currentColor" : "none"}
                    />
                  </button>
                </div>

                <div className="meal-info">
                  <h3>{meal.name}</h3>
                  <p>{meal.description}</p>

                  <div className="serving-size">
                    Serving Size: {meal.serving_size || "Not specified"}
                  </div>

                  <div className="nutrition-info">
                    <span>{meal.calories} kcal</span>
                    <span>{meal.protein}g Protein</span>
                    <span>{meal.carbs}g Carbs</span>
                    <span>{meal.fat}g Fat</span>
                    <span>{meal.fiber}g Fiber</span>
                    <span>{meal.sugar}g Sugar</span>
                    <span>{meal.sodium}mg Sodium</span>
                  </div>

                  <div className="meal-bottom">
                    <h4>₹{meal.price}</h4>

                    {!meal.is_available && (
                      <span className="out-of-stock-text">Out of Stock</span>
                    )}

                    <button
                      disabled={!meal.is_available}
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(meal);
                      }}
                      aria-label={`Add ${meal.name} to cart`}
                    >
                      <ShoppingBag size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-results favorites-empty">
            {showFavorites ? (
              <>
                <Heart size={45} />
                <h3>No Favorites Yet!</h3>
                <p>Tap the heart icon on any meal to save it here.</p>
                <button className="primary-btn" onClick={openAllMeals}>
                  Explore Meals <ArrowRight size={18} />
                </button>
              </>
            ) : (
              <p>No meals found. Try another search or category.</p>
            )}
          </div>
        )}
      </section>

      <section className="why-section" id="about">
        <div className="section-heading">
          <span>WHY ONEDIET?</span>
          <h2>Healthy Eating Made Simple</h2>
          <p>We make choosing nutritious food easier for everyone.</p>
        </div>

        <div className="why-grid">
          <div className="why-card">
            <Leaf size={32} />
            <h3>Fresh Ingredients</h3>
            <p>Enjoy meals prepared with fresh ingredients.</p>
          </div>

          <div className="why-card">
            <Heart size={32} />
            <h3>Nutrition Focused</h3>
            <p>Understand the nutritional value of your meals.</p>
          </div>

          <div className="why-card">
            <Sparkles size={32} />
            <h3>Personalized Choices</h3>
            <p>Find meals that match your health and fitness goals.</p>
          </div>
        </div>
      </section>

      <section className="ai-section" id="assistant">
        <div className="ai-content">
          <span>
            <Sparkles size={17} /> SMART FOOD ASSISTANT
          </span>
          <h2>Not Sure What to Eat?</h2>
          <p>
            Our AI food assistant will help you explore meals according
            to your budget, food preferences and fitness goals.
          </p>
          <button className="ai-btn">
            Chat with AI <ArrowRight size={18} />
          </button>
        </div>

        <div className="ai-preview">
          <div className="chat-header">
            <Sparkles size={20} />
            <strong>OneDiet AI Assistant</strong>
          </div>
          <div className="chat-message user-message">
            Suggest a high protein meal.
          </div>
          <div className="chat-message bot-message">
            Sure! Let's explore our high protein meals. 🥗
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-content">
          <div className="footer-brand">
            <a href="#home" className="logo" onClick={openAllMeals}>
              <Leaf size={24} />
              OneDiet<span>.</span>
            </a>
            <p>
              Eat healthy, stay fit and make better food choices with OneDiet.
            </p>
          </div>

          <div className="footer-links">
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#menu" onClick={openAllMeals}>Our Menu</a>
            <a href="#categories">Categories</a>
            <a href="#about">About Us</a>
          </div>

          <div className="footer-links">
            <h3>Our Services</h3>
            <a href="#menu">Healthy Food</a>
            <a href="#menu">High Protein</a>
            <a href="#assistant">AI Assistant</a>
          </div>

          <div className="footer-links">
            <h3>Contact</h3>
            <p>Email: hello@onediet.com</p>
            <p>India</p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} OneDiet. All rights reserved.</p>
          <p>Eat Smart. Live Healthy. 🌿</p>
        </div>
      </footer>

      {showCart && (
        <div className="cart-overlay" onClick={() => setShowCart(false)}>
          <div className="cart-panel" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header">
              <h2>Your Cart ({totalItems})</h2>
              <button
                className="close-cart"
                onClick={() => setShowCart(false)}
                aria-label="Close cart"
              >
                <X size={23} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <ShoppingBag size={55} />
                <h3>Your cart is empty</h3>
                <p>Add some healthy meals to get started!</p>
                <button
                  className="primary-btn"
                  onClick={() => {
                    setShowCart(false);
                    document.getElementById("menu")?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }}
                >
                  Explore Meals
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={item.image} alt={item.name} />

                      <div className="cart-item-details">
                        <h3>{item.name}</h3>
                        <p>₹{item.price} each</p>

                        <div className="quantity-controls">
                          <button onClick={() => updateQuantity(item.id, -1)}>
                            <Minus size={15} />
                          </button>
                          <span>{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)}>
                            <Plus size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-right">
                        <strong>₹{item.price * item.quantity}</strong>
                        <button
                          className="remove-item"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div className="cart-total">
                    <span>Total Amount</span>
                    <strong>₹{totalPrice}</strong>
                  </div>

                  <button
                    className="checkout-btn"
                    onClick={() => {
                      setShowCart(false);
                      setShowCheckout(true);
                    }}
                  >
                    Proceed to Checkout <ArrowRight size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {selectedFood && (
        <div
          className="food-modal-overlay"
          onClick={() => setSelectedFood(null)}
        >
          <div className="food-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="close-modal"
              onClick={() => setSelectedFood(null)}
              aria-label="Close food details"
            >
              <X size={22} />
            </button>

            <div className="food-modal-image">
              <img src={selectedFood.image} alt={selectedFood.name} />
            </div>

            <div className="food-modal-content">
              <span className="meal-category">{selectedFood.category}</span>
              <h2>{selectedFood.name}</h2>
              <p>{selectedFood.description}</p>

              <div className="serving-size">
                Serving Size: {selectedFood.serving_size || "Not specified"}
              </div>

              <h3>Nutrition Information</h3>

              <div className="nutrition-grid">
                <div><strong>{selectedFood.calories}</strong><span>Calories</span></div>
                <div><strong>{selectedFood.protein}g</strong><span>Protein</span></div>
                <div><strong>{selectedFood.carbs}g</strong><span>Carbs</span></div>
                <div><strong>{selectedFood.fat}g</strong><span>Fat</span></div>
              </div>

              <div className="food-modal-bottom">
                <strong>₹{selectedFood.price}</strong>

                <button
                  className="favorite-modal-btn"
                  onClick={() => toggleFavorite(selectedFood)}
                >
                  <Heart
                    size={19}
                    fill={isFavorite(selectedFood.id) ? "currentColor" : "none"}
                  />
                  {isFavorite(selectedFood.id) ? "Saved" : "Favorite"}
                </button>

                <button
                  className="primary-btn"
                  disabled={!selectedFood.is_available}
                  onClick={() => {
                    addToCart(selectedFood);
                    setSelectedFood(null);
                  }}
                >
                  <ShoppingBag size={18} /> Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-login-otp" element={<LoginOTP />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="foods" element={<AdminFoods />} />
        </Route>

        <Route
          path="/admin/foods"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminFoods />
            </ProtectedRoute>
          }
        />
      </Routes>

      <NutritionChatbot />
    </BrowserRouter>
  );
}

export default App;
