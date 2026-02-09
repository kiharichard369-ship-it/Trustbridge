import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { addToCart, fetchCart } from '../redux/cartSlice';  // 🔧 ADDED: fetchCart import
import PriceHistoryChart from '../components/PriceHistoryChart';
import '../styles/ProductDetail.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ProductDetail = () => {
  const { product_id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [product, setProduct] = useState(null);
  const [merchant, setMerchant] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [priceComparison, setPriceComparison] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [mainImage, setMainImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addingToCart, setAddingToCart] = useState(false);

  // Single master effect - run all fetches in parallel when product_id changes
  useEffect(() => {
    let isMounted = true;

    const fetchAllData = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log(`🚀 Fetching all data for product ID: ${product_id}`);

        // Fetch product details
        const productResponse = await axios.get(`${API_URL}/products/${product_id}`);

        if (!isMounted) return;

        if (productResponse.data.success) {
          const prod = productResponse.data.product;
          setProduct(prod);
          setMerchant({
            merchant_business_name: prod.merchant_business_name,
            merchant_location: prod.merchant_location,
            merchant_credibility_score: prod.merchant_credibility_score,
            merchant_id: prod.product_merchant_id
          });
          setMainImage(prod.product_image_url);
          console.log(`✅ Product loaded: ${prod.product_name}`);

          // Fetch price history in parallel
          fetchPriceHistory(product_id);

          // Fetch price comparison after we have product name
          fetchPriceComparison(prod.product_name);
        }
      } catch (err) {
        console.error('❌ Error fetching product:', err.message);
        if (isMounted) {
          setError('Failed to load product details');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    const fetchPriceHistory = async (id) => {
      try {
        const historyResponse = await axios.get(`${API_URL}/prices/${id}/history?days=30`);

        if (!isMounted) return;

        if (historyResponse.data.success) {
          setPriceHistory(historyResponse.data.history || []);
          console.log(`✅ Price history loaded: ${historyResponse.data.history?.length || 0} records`);
        }
      } catch (err) {
        console.error('Price history error:', err.message);
      }
    };

    const fetchPriceComparison = async (productName) => {
      try {
        const comparisonResponse = await axios.get(
          `${API_URL}/prices/compare?product_name=${encodeURIComponent(productName)}`
        );

        if (!isMounted) return;

        if (comparisonResponse.data.success) {
          setPriceComparison(comparisonResponse.data.data || []);
          console.log(`✅ Price comparison loaded: ${comparisonResponse.data.data?.length || 0} variants`);
        }
      } catch (err) {
        console.error('Price comparison error:', err.message);
      }
    };

    fetchAllData();

    // Cleanup function - prevents state updates if component unmounts
    return () => {
      isMounted = false;
    };
  }, [product_id]); // ONLY product_id

  // Handlers
  const handleQuantityChange = (e) => {
    const value = parseInt(e.target.value);
    if (value >= 1 && value <= (product?.product_stock_quantity || 100)) {
      setQuantity(value);
    }
  };

  const handleQuantityIncrement = () => {
    if (quantity < (product?.product_stock_quantity || 100)) {
      setQuantity(quantity + 1);
    }
  };

  const handleQuantityDecrement = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  // 🔧 FIXED: Complete rewrite with fetchCart integration
  const handleAddToCart = async () => {
    try {
      setAddingToCart(true);
      console.log('🛒 Adding item to cart:', { product_id: parseInt(product_id), item_quantity: quantity });
      
      // Step 1: Add item to cart
      const addResult = await dispatch(addToCart({ product_id: parseInt(product_id), item_quantity: quantity }));
      console.log('✅ Item added to cart:', addResult.payload);
      
      // Step 2: Immediately fetch fresh cart data from backend
      console.log('📥 Fetching fresh cart data from backend...');
      await dispatch(fetchCart());
      console.log('✅ Cart data synchronized with backend');
      
      alert('✅ Added to cart successfully!');
      
      // Step 3: Navigate to cart after both operations complete
      setTimeout(() => {
        console.log('🔄 Navigating to shopping cart...');
        navigate('/cart');
      }, 500);
    } catch (err) {
      console.error('❌ Add to cart error:', err);
      alert('❌ Failed to add item to cart. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  // Render states
  if (loading) {
    return <div className="product-detail loading-state">Loading product details...</div>;
  }

  if (error) {
    return (
      <div className="product-detail error-state">
        <h2>❌ {error}</h2>
        <button onClick={() => (window.location.href = '/products')} className="btn-back">
          Back to Products
        </button>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-detail not-found">
        <h2>Product not found</h2>
        <button onClick={() => (window.location.href = '/products')} className="btn-back">
          Back to Products
        </button>
      </div>
    );
  }

  return (
    <div className="product-detail" style={{ minHeight: '100vh' }}>
      <div className="product-container">
        {/* Product Gallery Section */}
        <section className="product-gallery">
          <div className="main-image-container">
            <img
              src={mainImage || '/placeholder-product.png'}
              alt={product.product_name}
              className="main-image"
              onError={(e) => (e.target.src = '/placeholder-product.png')}
            />
          </div>

          {product.product_images && product.product_images.length > 0 && (
            <div className="thumbnail-gallery">
              <img
                src={product.product_image_url || '/placeholder-product.png'}
                alt={product.product_name}
                className="thumbnail"
                onClick={() => setMainImage(product.product_image_url)}
                onError={(e) => (e.target.src = '/placeholder-product.png')}
              />
              {product.product_images.map((img, idx) => (
                <img
                  key={idx}
                  src={img.image_url}
                  alt={img.image_alt_text || `Product image ${idx + 1}`}
                  className="thumbnail"
                  onClick={() => setMainImage(img.image_url)}
                  onError={(e) => (e.target.src = '/placeholder-product.png')}
                />
              ))}
            </div>
          )}
        </section>

        {/* Product Information Section */}
        <section className="product-info">
          <div className="product-header">
            <h1>{product.product_name}</h1>
            <span className="category-badge">
              {product.product_category.replace(/_/g, ' ').toUpperCase()}
            </span>
          </div>

          <div className="price-section">
            <div className="current-price">
              <span className="label">Price:</span>
              <span className="price">
                KES{' '}
                {(typeof product.product_price === 'number'
                  ? product.product_price
                  : 0
                ).toLocaleString()}
              </span>
            </div>

            {priceHistory.length > 0 && (
              <div className="price-info">
                <span className="label">30-Day Avg:</span>
                <span className="avg-price">
                  KES{' '}
                  {Math.round(
                    priceHistory.reduce((sum, p) => sum + p.price_amount, 0) /
                      priceHistory.length
                  ).toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="product-description">
            <h3>Description</h3>
            <p>{product.product_description || 'No description available'}</p>
          </div>

          <div className="product-meta">
            <div className="meta-item">
              <span className="label">Stock Available:</span>
              <span className="value">{product.product_stock_quantity} units</span>
            </div>
            <div className="meta-item">
              <span className="label">Status:</span>
              <span className={`status ${product.product_status}`}>
                {product.product_status || 'active'}
              </span>
            </div>
          </div>

          {/* Merchant Information Card */}
          {merchant && (
            <section className="merchant-card">
              <h3>Sold by</h3>
              <div className="merchant-info">
                <div className="merchant-details">
                  <h4>{merchant.merchant_business_name}</h4>
                  <p className="location">
                    📍 {merchant.merchant_location || 'Location not specified'}
                  </p>
                </div>
                <div className="merchant-rating">
                  <div className="credibility-score">
                    <span className="stars">
                      ⭐{' '}
                      {(typeof merchant.merchant_credibility_score === 'number'
                        ? merchant.merchant_credibility_score
                        : 0
                      ).toFixed(1)}
                    </span>
                    <span className="label">Credibility</span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Quantity Selector & Add to Cart */}
          <section className="purchase-section">
            <div className="quantity-selector">
              <label>Quantity:</label>
              <div className="quantity-control">
                <button
                  onClick={handleQuantityDecrement}
                  disabled={quantity === 1}
                  className="btn-qty"
                >
                  −
                </button>
                <input
                  type="number"
                  value={quantity}
                  onChange={handleQuantityChange}
                  min="1"
                  max={product.product_stock_quantity}
                  className="qty-input"
                />
                <button
                  onClick={handleQuantityIncrement}
                  disabled={quantity >= product.product_stock_quantity}
                  className="btn-qty"
                >
                  +
                </button>
              </div>
              <span className="max-qty">Max: {product.product_stock_quantity}</span>
            </div>

            <button
              className="btn-add-to-cart"
              onClick={handleAddToCart}
              disabled={addingToCart || product.product_stock_quantity === 0}
            >
              {addingToCart ? 'Adding to Cart...' : 'Add to Cart'}
            </button>

            <button className="btn-wishlist">❤️ Add to Wishlist</button>
          </section>
        </section>
      </div>

      {/* Price History Chart */}
      {priceHistory.length > 0 && (
        <section className="price-history-section">
          <h2>Price Trend (Last 30 Days)</h2>
          <PriceHistoryChart priceHistory={priceHistory} />
        </section>
      )}

      {/* Price Comparison Table */}
      {priceComparison.length > 0 && (
        <section className="price-comparison-section">
          <h2>Price Comparison</h2>
          <div className="comparison-table-wrapper">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Merchant</th>
                  <th>Credibility</th>
                  <th>Price</th>
                  <th>Difference</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {priceComparison.slice(0, 5).map((item, idx) => {
                  const lowestPrice = Math.min(...priceComparison.map((p) => p.product_price));
                  const priceDiff = item.product_price - lowestPrice;
                  const isLowest = item.product_price === lowestPrice;

                  return (
                    <tr key={idx} className={isLowest ? 'lowest-price' : ''}>
                      <td className="rank">{idx + 1}</td>
                      <td className="merchant-name">{item.merchant_business_name}</td>
                      <td className="credibility">
                        ⭐{' '}
                        {(typeof item.merchant_credibility_score === 'number'
                          ? item.merchant_credibility_score
                          : 0
                        ).toFixed(1)}
                      </td>
                      <td className="price">
                        KES{' '}
                        {(typeof item.product_price === 'number'
                          ? item.product_price
                          : 0
                        ).toLocaleString()}
                        {isLowest && <span className="badge">Lowest</span>}
                      </td>
                      <td className="difference">
                        {priceDiff > 0 ? `+KES ${priceDiff.toLocaleString()}` : 'Lowest'}
                      </td>
                      <td className="action">
                        <button className="btn-view">View</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Related Products */}
      <section className="related-products">
        <h2>Related Products</h2>
        <p className="placeholder">Related products will be shown here</p>
      </section>
    </div>
  );
};

export default ProductDetail;